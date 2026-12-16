export function renderFooter() {
  const root = document.getElementById('footer-root');
  if (!root) return;

  root.innerHTML = `
    <div class="container footer-inner">
      <div class="footer-brand">
        <span class="footer-logo">LeaseBilis</span>
        <p class="text-muted text-sm">Verified residential leasing, transparent contracts, and instant digital rent payments across the Philippines.</p>
      </div>
      <div class="footer-links">
        <a href="./home.html">Home</a>
        <a href="./explore.html">Explore Units</a>
        <a href="./map.html">Map View</a>
        <a href="./leases.html">My Leases</a>
        <a href="./landlord.html">Landlord Portal</a>
      </div>
      <p class="text-muted text-xs">© 2026 LeaseBilis Technologies. All rights reserved.</p>
    </div>
  `;
}
