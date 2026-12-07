import { store } from '../state/store.js';
import { getBrandLogoSVG, getHeroIllustrationSVG } from '../utils/illustrations.js';
import { showToast } from '../components/toast.js';
import { apiRequest, authToken } from '../api/client.js';
const root = document.getElementById('app-root');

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
     <img src="./images/login-banner.png" alt="LeaseBilis Branding" class="auth-hero-img" />
    </div>
  </section>

  <section class="auth-form-panel">
    <div class="auth-card">
      <h2 class="text-2xl" style="margin-bottom:0.25rem;">Sign In</h2>
      <p class="text-sm text-muted" style="margin-bottom:1.5rem;">Enter your LeaseBilis account credentials.</p>

      <form id="login-form">
        <div class="form-group">
          <label class="form-label" for="login-email">Email Address</label>
          <input id="login-email" name="email" type="email" class="form-control" placeholder="alex.rivera@leasebilis.ph" required />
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

document.getElementById('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const role = fd.get('role');
  store.login({ email: fd.get('email'), role });
  showToast('Signed in successfully!');
  window.location.href = role === 'landlord' ? './landlord.html' : './home.html';
});

document.getElementById('demo-login-btn').addEventListener('click', () => {
  store.login({ email: 'alex.rivera@leasebilis.ph', role: 'tenant' });
  window.location.href = './home.html';
});
