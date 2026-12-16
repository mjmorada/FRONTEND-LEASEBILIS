import { store } from '../state/store.js';

export function renderFooter() {
  const root = document.getElementById('footer-root');
  if (!root) return;

  const { currentUser } = store.getState();
  const isAuthenticated = Boolean(currentUser?.isAuthenticated);
  const role = currentUser?.role || 'tenant';

  let linksHtml = `<a href="./home.html">Home</a>`;

  if (isAuthenticated) {
    linksHtml += `
      <a href="./explore.html">Explore Units</a>
      <a href="./map.html">Map View</a>
    `;
    if (role === 'tenant') {
      linksHtml += `<a href="./leases.html">My Leases</a>`;
    } else if (role === 'landlord') {
      linksHtml += `<a href="./landlord.html">Landlord Portal</a>`;
    } else if (role === 'admin') {
      linksHtml += `<a href="./admin.html">Admin Portal</a>`;
    }
  } else {
    linksHtml += `
      <a href="./login.html">Sign In</a>
      <a href="./register.html">Create Account</a>
    `;
  }

  root.innerHTML = `
    <div class="container footer-inner">
      <div class="footer-brand">
        <span class="footer-logo">LeaseBilis</span>
        <p class="text-muted text-sm">Verified residential leasing, transparent contracts, and instant digital rent payments in Naga City.</p>
      </div>
      <div class="footer-links">
        ${linksHtml}
      </div>
      <p class="text-muted text-xs">© 2026 LeaseBilis Technologies. All rights reserved.</p>
    </div>
  `;
}
