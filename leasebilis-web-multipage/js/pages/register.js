import { store } from '../state/store.js';
import { getBrandLogoSVG } from '../utils/illustrations.js';
import { showToast } from '../components/toast.js';
import { apiRequest, authToken } from '../api/client.js';

const root = document.getElementById('app-root');
let selectedRole = 'tenant';

root.innerHTML = `
  <section class="auth-brand-panel">
    <div>
      <a href="./home.html" class="brand-link">
        <span class="brand-mark">${getBrandLogoSVG()}</span>
        <span>LeaseBilis</span>
      </a>
      <h1>Start leasing with zero guesswork.</h1>
      <p>Create a free account to apply for verified units, sign digital contracts, or list your properties.</p>
    </div>

    <div style="margin-top:2rem;">
      <img src="./images/login-banner.png" alt="LeaseBilis Branding" class="auth-hero-img" />
    </div>
  </section>

  <section class="auth-form-panel">
    <div class="auth-card">
      <h2 class="text-2xl" style="margin-bottom:0.25rem;">Create Account</h2>
      <p class="text-sm text-muted" style="margin-bottom:1.25rem;">Choose your account type to get started.</p>

      <div class="role-toggle" id="role-toggle">
        <button type="button" class="role-option active" data-role="tenant">I'm a Tenant</button>
        <button type="button" class="role-option" data-role="landlord">I'm a Landlord</button>
      </div>

      <form id="register-form">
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
          <input id="reg-password" name="password" type="password" minlength="6" class="form-control" placeholder="At least 6 characters" required />
        </div>

        <label style="display:flex; align-items:flex-start; gap:0.5rem; font-size:0.8rem; color:var(--text-secondary); margin-bottom:1rem;">
          <input type="checkbox" required style="margin-top:0.2rem;" />
          <span>I agree to the LeaseBilis Terms of Service and Privacy Policy.</span>
        </label>

        <button type="submit" class="btn btn-primary btn-full">Create Account</button>
      </form>

      <p class="text-sm text-muted" style="text-align:center; margin-top:1.25rem;">
        Already have an account? <a href="./login.html" class="text-green font-semibold">Sign in</a>
      </p>
    </div>
  </section>
`;

document.querySelectorAll('.role-option').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRole = btn.dataset.role;
    document.querySelectorAll('.role-option').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn ? submitBtn.textContent : 'Create Account';
  const fd = new FormData(e.target);

  const payload = {
    name: (fd.get('name') || '').toString().trim(),
    email: (fd.get('email') || '').toString().trim(),
    password: (fd.get('password') || '').toString()
  };

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';
    }

    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: payload
    });

    const token = data?.access_token || data?.token;
    if (token) authToken.set(token);

    const registeredRole = data?.user?.role || selectedRole;
    store.register({
      name: data?.user?.name || payload.name,
      email: data?.user?.email || payload.email,
      role: registeredRole
    });

    showToast('Account created! Welcome to LeaseBilis.');
    window.location.href = registeredRole === 'landlord' ? './landlord.html' : './home.html';
  } catch (err) {
    console.error('Register error:', err);
    showToast(err.message || 'Registration failed.', 'error');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
});