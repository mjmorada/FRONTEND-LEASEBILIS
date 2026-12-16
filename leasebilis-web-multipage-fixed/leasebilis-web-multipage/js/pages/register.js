import { store } from '../state/store.js';
import { getBrandLogoSVG } from '../utils/illustrations.js';
import { escapeHTML } from '../utils/formatters.js';
import { showToast } from '../components/toast.js';
import { apiRequest, authToken } from '../api/client.js';

const root = document.getElementById('app-root');
const ADMIN_SETUP_CODE = 'LEASEBILIS-ADMIN';
const ADMIN_STORAGE_KEY = 'leasebilis_admin_state_v1';

const params = new URLSearchParams(window.location.search);
let selectedRole = ['tenant', 'landlord', 'admin'].includes(params.get('role'))
  ? params.get('role')
  : 'tenant';

function isRegistrationAllowed() {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw);
    return parsed?.settings?.allowNewRegistrations !== false;
  } catch {
    return true;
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
      <h1>Start leasing with zero guesswork.</h1>
      <p>Create a free account to apply for verified units, sign digital contracts, or list your properties in Naga City.</p>
    </div>

    <div style="margin-top:2rem;">
      <img src="./images/login-banner.png" alt="LeaseBilis Branding" class="auth-hero-img" style="border-radius:12px;" />
    </div>
  </section>

  <section class="auth-form-panel">
    <div class="auth-card">
      ${activeSessionBanner}
      <h2 class="text-2xl" style="margin-bottom:0.25rem;">Create Account</h2>
      <p class="text-sm text-muted" style="margin-bottom:1.25rem;">Choose your account type to get started.</p>

      <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:0.5rem; margin-bottom:1.25rem;">
        <button type="button" class="btn btn-outline btn-sm" data-role-btn="tenant">I'm a Tenant</button>
        <button type="button" class="btn btn-outline btn-sm" data-role-btn="landlord">I'm a Landlord</button>
        <button type="button" class="btn btn-outline btn-sm" data-role-btn="admin">I'm an Admin</button>
      </div>

      <form id="register-form">
        <div class="form-group" id="admin-code-group" style="display:none;">
          <label class="form-label" for="reg-admin-code">Admin Access Code</label>
          <input
            id="reg-admin-code"
            name="adminCode"
            type="password"
            class="form-control"
            placeholder="Enter admin setup code"
          />
          <small class="text-xs text-muted">Required to register an Administrator account.</small>
        </div>

        <div class="form-group">
          <label class="form-label" for="reg-name">Full Name</label>
          <input id="reg-name" name="name" type="text" class="form-control" placeholder="Juan Dela Cruz" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="reg-email">Email Address</label>
          <input id="reg-email" name="email" type="email" class="form-control" placeholder="juan@example.com" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="reg-phone">Mobile Number</label>
          <input id="reg-phone" name="phone" type="tel" class="form-control" placeholder="+63 917 123 4567" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="reg-password">Password</label>
          <input id="reg-password" name="password" type="password" class="form-control" placeholder="At least 6 characters" minlength="6" required />
        </div>

        <div class="form-group" style="margin-top:0.75rem;">
          <label style="display:flex; align-items:flex-start; gap:0.55rem; font-size:0.82rem; color:var(--text-secondary); cursor:pointer;">
            <input type="checkbox" name="terms" required style="margin-top:0.2rem;" />
            <span>I agree to the LeaseBilis Terms of Service and Privacy Policy.</span>
          </label>
        </div>

        <button type="submit" class="btn btn-primary btn-full" style="margin-top:0.5rem;">Create Account</button>
      </form>

      <p class="text-sm text-muted" style="text-align:center; margin-top:1.25rem;">
        Already have an account? <a href="./login.html" class="text-green font-semibold">Sign in</a>
      </p>
    </div>
  </section>
`;

const adminCodeGroup = document.getElementById('admin-code-group');
const adminCodeInput = document.getElementById('reg-admin-code');

function updateRoleUI() {
  document.querySelectorAll('[data-role-btn]').forEach((btn) => {
    const isSelected = btn.dataset.roleBtn === selectedRole;
    btn.style.borderColor = isSelected ? 'var(--green-800, #166534)' : 'var(--border-subtle)';
    btn.style.background = isSelected ? 'var(--green-50, #f0fdf4)' : '#fff';
    btn.style.color = isSelected ? 'var(--green-800, #166534)' : 'inherit';
    btn.style.fontWeight = isSelected ? '600' : '500';
  });

  const isAdmin = selectedRole === 'admin';
  adminCodeGroup.style.display = isAdmin ? 'block' : 'none';
  adminCodeInput.required = isAdmin;
}

document.querySelectorAll('[data-role-btn]').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRole = btn.dataset.roleBtn;
    updateRoleUI();
  });
});

updateRoleUI();

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn ? submitBtn.textContent : 'Create Account';
  const fd = new FormData(e.target);

  const adminCode = (fd.get('adminCode') || '').toString().trim();
  const name = (fd.get('name') || '').toString().trim();
  const email = (fd.get('email') || '').toString().trim();
  const phone = (fd.get('phone') || '').toString().trim();
  const password = (fd.get('password') || '').toString();

  if (selectedRole !== 'admin' && !isRegistrationAllowed()) {
    showToast('New registrations are temporarily paused by the administrator.', 'error');
    return;
  }

  if (selectedRole === 'admin' && adminCode !== ADMIN_SETUP_CODE) {
    showToast('Invalid Admin Access Code.', 'error');
    return;
  }

  // Send a backend-compatible role so Render does not reject 'admin' with a 400 error
  const backendRole = selectedRole === 'admin' ? 'landlord' : selectedRole;

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';
    }

    let data;
    try {
      data = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name, email, password, phone, role: backendRole }
      });
    } catch (firstErr) {
      const msg = String(firstErr.message || '').toLowerCase();
      if (msg.includes('role') || msg.includes('phone') || msg.includes('property')) {
        data = await apiRequest('/auth/register', {
          method: 'POST',
          body: { name, email, password }
        });
      } else {
        throw firstErr;
      }
    }

    const token = data?.access_token || data?.token;
    if (token) authToken.set(token);

    store.register({
      name: data?.user?.name || name,
      email: data?.user?.email || email,
      phone,
      role: selectedRole
    });

    showToast('Account created successfully!');
    redirectByRole(selectedRole);
  } catch (err) {
    console.error('Registration error:', err);
    showToast(err.message || 'Unable to create account.', 'error');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
});
