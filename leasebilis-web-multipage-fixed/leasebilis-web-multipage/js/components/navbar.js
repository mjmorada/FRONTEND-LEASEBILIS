import { store } from '../state/store.js';
import { getBrandLogoSVG } from '../utils/illustrations.js';
import { escapeHTML } from '../utils/formatters.js';

export function renderNavbar(activePage) {
  const root = document.getElementById('navbar-root');
  if (!root) return;

  const { currentUser, threads } = store.getState();
  const isAuthenticated = Boolean(currentUser?.isAuthenticated);
  const role = currentUser?.role || 'tenant';
  const userEmail = (currentUser?.email || '').trim().toLowerCase();

  const visibleThreads = (threads || []).filter((t) => {
    if (!isAuthenticated) return false;
    if (role === 'admin') return true;
    if (userEmail === 'demo@leasebilis.ph') return t.tenantEmail === 'demo@leasebilis.ph';
    return (
      (t.tenantEmail && t.tenantEmail.toLowerCase() === userEmail) ||
      (t.landlordEmail && t.landlordEmail.toLowerCase() === userEmail)
    );
  });

  const unreadCount = visibleThreads.reduce((acc, t) => acc + (t.unread || 0), 0);

  const navItems = [];

  if (isAuthenticated) {
    navItems.push(
      { key: 'explore', href: './explore.html', label: 'Explore' },
      { key: 'map', href: './map.html', label: 'Map View' }
    );

    if (role === 'tenant') {
      navItems.push({ key: 'leases', href: './leases.html', label: 'My Leases' });
    }

    navItems.push({
      key: 'messages',
      href: './messages.html',
      label: unreadCount > 0 ? `Messages (${unreadCount})` : 'Messages'
    });

    if (role === 'landlord') {
      navItems.push({ key: 'landlord', href: './landlord.html', label: 'Landlord Portal' });
    }

    if (role === 'admin') {
      navItems.push({ key: 'admin', href: './admin.html', label: 'Admin Portal' });
    }
  }

  const roleLabel =
    role === 'admin' ? 'Admin' : role === 'landlord' ? 'Landlord' : 'Tenant';

  root.innerHTML = `
    <div class="container navbar-inner">
      <a href="./home.html" class="brand-link">
        <span class="brand-mark">${getBrandLogoSVG()}</span>
        <span>LeaseBilis</span>
      </a>

      ${
        navItems.length > 0
          ? `
        <nav class="nav-links" aria-label="Main navigation">
          ${navItems
            .map(
              (item) => `
              <a href="${item.href}" class="nav-link ${activePage === item.key ? 'active' : ''}">
                ${item.label}
              </a>`
            )
            .join('')}
        </nav>
      `
          : ''
      }

      <div class="nav-actions">
        ${
          isAuthenticated
            ? `
          <span class="btn btn-sm btn-ghost-light" style="cursor:default;">
            ${escapeHTML((currentUser.name || 'User').split(' ')[0])} (${roleLabel})
          </span>
          <button id="logout-btn" class="btn btn-sm btn-secondary" type="button">Sign Out</button>
        `
            : `
          <a href="./login.html" class="btn btn-sm btn-ghost-light">Sign In</a>
          <a href="./register.html" class="btn btn-sm btn-secondary">Register</a>
        `
        }
      </div>
    </div>
  `;

  const logoutBtn = root.querySelector('#logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      store.logout();
      window.location.href = './login.html';
    });
  }
}
