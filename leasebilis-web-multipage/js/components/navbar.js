import { store } from '../state/store.js';
import { getBrandLogoSVG } from '../utils/illustrations.js';
import { escapeHTML } from '../utils/formatters.js';
import { showToast } from './toast.js';

export function renderNavbar(activePage) {
  const root = document.getElementById('navbar-root');
  if (!root) return;

  const { currentUser, threads } = store.getState();
  const unreadCount = threads.reduce((acc, t) => acc + (t.unread || 0), 0);

  const navItems = [
    { key: 'explore', href: './explore.html', label: 'Explore' },
    { key: 'map', href: './map.html', label: 'Map View' },
    { key: 'leases', href: './leases.html', label: 'My Leases' },
    {
      key: 'messages',
      href: './messages.html',
      label: unreadCount > 0 ? `Messages (${unreadCount})` : 'Messages'
    },
    { key: 'landlord', href: './landlord.html', label: 'Landlord Portal' }
  ];

  root.innerHTML = `
    <div class="container navbar-inner">
      <a href="./home.html" class="brand-link">
        <span class="brand-mark">${getBrandLogoSVG()}</span>
        <span>LeaseBilis</span>
      </a>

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

      <div class="nav-actions">
        ${
          currentUser.isAuthenticated
            ? `
          <button id="role-switch-btn" class="btn btn-sm btn-ghost-light" type="button" title="Switch active workspace role">
            ${escapeHTML(currentUser.name.split(' ')[0])} (${currentUser.role === 'tenant' ? 'Tenant' : 'Landlord'})
          </button>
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

  const roleBtn = root.querySelector('#role-switch-btn');
  if (roleBtn) {
    roleBtn.addEventListener('click', () => {
      const nextRole = store.toggleRole();
      showToast(`Switched to ${nextRole === 'tenant' ? 'Tenant' : 'Landlord'} mode`);
      if (nextRole === 'landlord' && activePage !== 'landlord') {
        window.location.href = './landlord.html';
      } else if (nextRole === 'tenant' && activePage === 'landlord') {
        window.location.href = './leases.html';
      }
    });
  }

  const logoutBtn = root.querySelector('#logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      store.logout();
      window.location.href = './login.html';
    });
  }
}
