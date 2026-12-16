import { store } from '../state/store.js';
import { getBrandLogoSVG } from '../utils/illustrations.js';
import { escapeHTML } from '../utils/formatters.js';
import { showToast } from '../components/toast.js';
import { apiRequest, authToken } from '../api/client.js';

const root = document.getElementById('app-root');
const ROLES_STORAGE_KEY = 'leasebilis_account_roles_v1';
const ADMIN_STORAGE_KEY = 'leasebilis_admin_state_v1';

function getSavedRoleForEmail(email) {
  try {
    const map = JSON.parse(localStorage.getItem(ROLES_STORAGE_KEY) || '{}');
    return map[(email || '').trim().toLowerCase()] || null;
  } catch {
    return null;
  }
}

function getAdminUserRecord(email) {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const key = (email || '').trim().toLowerCase();
    return (parsed.users || []).find((u) => (u.email || '').trim().toLowerCase() === key) || null;
  } catch {
    return null;
  }
}

function getDashboardUrl(role) {
  if (role === 'admin') return './admin.html';
  if (role === 'landlord') return './landlord.html';
  return './home.html';
}

function redirectByRole(role) {
  window.location.href = getDashboardUrl(role);
}

const existingUser = store.getState().currentUser;
const activeSessionBanner = existingUser?.isAuthenticated
  ? `
    <div class="card" style="background:var(--green-50); border-color:var(--green-700); padding:0.85rem 1rem; margin-bottom:1.25rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <div class="text-xs">
          <span class="text-muted">Active session in this tab:</span><br />
          <strong class="text-green">${escapeHTML(existingUser.name)} (${escapeHTML(existingUser.role)})</strong>
        </div>
        <a href="${getDashboardUrl(existingUser.role)}" class="btn btn-sm btn-primary">Continue →</a>
      </div>
    </div>
  `
  : '';

root.innerHTML = `
  <section class="auth-brand-panel">
    <div>
      <a href="./home.html" class="brand-link">
        <span class="brand-mark">${getBrandLogoSVG()}</span>
        <span>LeaseBilis</span>
      </a>
      <h1>Welcome back to faster, verified leasing.</h1>
      <p>Sign in to manage active leases, pay monthly rent, or review incoming tenant applications.</p>
    </div>

    <div style="margin-top:2rem;">
      <img src="./images/login-banner.png" alt="LeaseBilis Branding" class="auth-hero-img" style="border-radius:12px;" />
    </div>
  </section>

  <section class="auth-form-panel">
    <div class="auth-card">
      ${activeSessionBanner}
      <h2 class="text-2xl" style="margin-bottom:0.25rem;">Sign In</h2>
      <p class="text-sm text-muted" style="margin-bottom:1.5rem;">Enter your LeaseBilis account credentials.</p>

      <form id="login-form">
        <div class="form-group">
          <label class="form-label" for="login-email">Email Address</label>
          <input id="login-email" name="email" type="email" class="form-control" placeholder="juan@example.com" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="login-password">Password</label>
          <input id="login-password" name="password" type="password" class="form-control" placeholder="••••••••" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="login-role">Sign in as</label>
          <select id="login-role" name="role" class="form-control">
            <option value="tenant">Tenant</option>
            <option value="landlord">Landlord</option>
            <option value="admin">Administrator</option>
          </select>
        </div>

        <button type="submit" class="btn btn-primary btn-full" style="margin-top:0.5rem;">Sign In</button>
      </form>

      <button id="demo-login-btn" type="button" class="btn btn-secondary btn-full" style="margin-top:0.65rem;">
        Continue with Demo Account
      </button>

      <p class="text-sm text-muted" style="text-align:center; margin-top:1.25rem;">
        Don't have an account? <a href="./register.html" class="text-green font-semibold">Create one</a>
      </p>
    </div>
  </section>
`;

const emailInput = document.getElementById('login-email');
const roleSelect = document.getElementById('login-role');

emailInput.addEventListener('blur', () => {
  const savedRole = getSavedRoleForEmail(emailInput.value);
  if (savedRole && ['tenant', 'landlord', 'admin'].includes(savedRole)) {
    roleSelect.value = savedRole;
  }
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn ? submitBtn.textContent : 'Sign In';
  const fd = new FormData(e.target);

  const selectedRole = (fd.get('role') || 'tenant').toString();
  const payload = {
    email: (fd.get('email') || '').toString().trim(),
    password: (fd.get('password') || '').toString()
  };

  const adminRecord = getAdminUserRecord(payload.email);
  if (adminRecord && adminRecord.status === 'suspended') {
    showToast('This account has been suspended by an administrator.', 'error');
    return;
  }

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
    }

    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: payload
    });

    const token = data?.access_token || data?.token;
    if (token) authToken.set(token);

    const userRole = selectedRole || adminRecord?.role || data?.user?.role || 'tenant';

    store.login({
      name: data?.user?.name || adminRecord?.name || (userRole === 'admin' ? 'Administrator' : undefined),
      email: data?.user?.email || payload.email,
      role: userRole
    });

    showToast('Signed in successfully!');
    redirectByRole(userRole);
  } catch (err) {
    console.error('Login error:', err);
    showToast(err.message || 'Invalid email or password.', 'error');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
});

document.getElementById('demo-login-btn').addEventListener('click', () => {
  authToken.clear();
  store.login({ name: 'Demo Tenant', email: 'demo@leasebilis.ph', role: 'tenant' });
  redirectByRole('tenant');
});
