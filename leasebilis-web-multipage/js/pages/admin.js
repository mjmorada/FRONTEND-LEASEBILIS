import { store } from '../state/store.js';
import { formatPHP, escapeHTML } from '../utils/formatters.js';
import { showToast } from '../components/toast.js';
import { mountPage } from './common.js';

const ADMIN_STORAGE_KEY = 'leasebilis_admin_state_v1';
const APP_STORAGE_KEY = 'leasebilis_mpa_state_v7';

const defaultAdminData = {
  users: [
    {
      id: 'usr-101',
      name: 'Alex Rivera',
      email: 'alex.rivera@leasebilis.ph',
      role: 'tenant',
      verified: true,
      status: 'active',
      joinedAt: '2026-10-12'
    },
    {
      id: 'usr-102',
      name: 'Lourdes Mendoza',
      email: 'lourdes.mendoza@leasebilis.ph',
      role: 'landlord',
      verified: true,
      status: 'active',
      joinedAt: '2026-10-18'
    },
    {
      id: 'usr-103',
      name: 'Ramon Alcala',
      email: 'ramon.alcala@leasebilis.ph',
      role: 'landlord',
      verified: true,
      status: 'active',
      joinedAt: '2026-11-02'
    },
    {
      id: 'usr-104',
      name: 'Teresita Imperial',
      email: 'teresita.imperial@leasebilis.ph',
      role: 'landlord',
      verified: false,
      status: 'active',
      joinedAt: '2026-11-25'
    },
    {
      id: 'usr-105',
      name: 'System Administrator',
      email: 'admin@leasebilis.ph',
      role: 'admin',
      verified: true,
      status: 'active',
      joinedAt: '2026-09-01'
    }
  ],
  reports: [
    {
      id: 'rep-301',
      category: 'Pricing Discrepancy',
      targetType: 'Property',
      targetTitle: 'Liboton Modern Cozy Studio',
      reportedBy: 'alex.rivera@leasebilis.ph',
      description: 'Tenant asked to clarify whether water sub-meter fee is included in the ₱5,500 monthly rate.',
      priority: 'medium',
      status: 'open',
      createdAt: '2026-12-08',
      adminNote: ''
    },
    {
      id: 'rep-302',
      category: 'ID Verification Check',
      targetType: 'Landlord',
      targetTitle: 'Teresita Imperial',
      reportedBy: 'System Audit',
      description: 'New Magsaysay Avenue landlord account submitted government ID and property title for review.',
      priority: 'high',
      status: 'investigating',
      createdAt: '2026-12-09',
      adminNote: 'Reviewing Naga City barangay clearance.'
    },
    {
      id: 'rep-303',
      category: 'Duplicate Photos',
      targetType: 'Property',
      targetTitle: 'Francia Riverside 1BR Apartment',
      reportedBy: 'maria.santos@example.com',
      description: 'Reported similar exterior photo angle; confirmed authentic by landlord walkthrough.',
      priority: 'low',
      status: 'resolved',
      createdAt: '2026-12-04',
      adminNote: 'Verified original unit photos with landlord.'
    }
  ],
  settings: {
    platformName: 'LeaseBilis Naga City',
    supportEmail: 'support@leasebilis.ph',
    defaultCity: 'Naga City, Camarines Sur',
    requireListingApproval: true,
    autoVerifyLandlords: false,
    allowNewRegistrations: true,
    maintenanceMode: false,
    announcementBanner: 'Verified residential leasing across Francia, Liboton, and Magsaysay.'
  }
};

function loadAdminState() {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(defaultAdminData));
      return structuredClone(defaultAdminData);
    }
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : structuredClone(defaultAdminData.users),
      reports: Array.isArray(parsed.reports) ? parsed.reports : structuredClone(defaultAdminData.reports),
      settings: { ...defaultAdminData.settings, ...(parsed.settings || {}) }
    };
  } catch {
    return structuredClone(defaultAdminData);
  }
}

function saveAdminState(adminState) {
  localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(adminState));
}

function syncPropertiesToMainStore(updatedProperties) {
  const current = store.getState();
  current.properties = updatedProperties;
  try {
    const raw = localStorage.getItem(APP_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : { ...current };
    parsed.properties = updatedProperties;
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(parsed));
  } catch (err) {
    console.error('Failed to sync properties to app storage:', err);
  }
}

let activeTab = 'overview';
let userSearch = '';
let userRoleFilter = 'all';
let propertyStatusFilter = 'all';
let reportStatusFilter = 'all';

mountPage('admin', (container) => {
  const { currentUser } = store.getState();

  if (!currentUser || currentUser.role !== 'admin') {
    container.innerHTML = `
      <section class="page-section">
        <div class="container" style="max-width: 560px;">
          <div class="card card-body" style="text-align:center; padding:2.25rem;">
            <span class="badge badge-green" style="margin-bottom:0.75rem;">Restricted Area</span>
            <h1 class="text-xl" style="margin-bottom:0.5rem;">Administrator Access Required</h1>
            <p class="text-sm text-secondary" style="margin-bottom:1.5rem;">
              You must sign in with an Administrator account to manage users, review property listings, handle reports, and edit platform settings.
            </p>
            <div style="display:flex; gap:0.75rem; justify-content:center; flex-wrap:wrap;">
              <a href="./login.html" class="btn btn-primary">Sign In as Admin</a>
              <a href="./register.html?role=admin" class="btn btn-secondary">Register Admin Account</a>
              <a href="./home.html" class="btn btn-outline">Back to Home</a>
            </div>
          </div>
        </div>
      </section>
    `;
    return;
  }

  const adminState = loadAdminState();

  // Ensure currently logged-in admin appears in user list
  if (!adminState.users.some((u) => u.email.toLowerCase() === currentUser.email.toLowerCase())) {
    adminState.users.unshift({
      id: `usr-${Date.now()}`,
      name: currentUser.name || 'Admin User',
      email: currentUser.email,
      role: 'admin',
      verified: true,
      status: 'active',
      joinedAt: new Date().toISOString().slice(0, 10)
    });
    saveAdminState(adminState);
  }

  const getCounts = () => {
    const state = store.getState();
    const latestProperties = state.properties || [];
    const latestLeases = state.leases || [];
    const latestApplications = state.applications || [];
    const verifiedCount = latestProperties.filter((p) => p.verified).length;
    const pendingCount = latestProperties.filter((p) => !p.verified).length;
    const openReportsCount = adminState.reports.filter(
      (r) => r.status === 'open' || r.status === 'investigating'
    ).length;
    const totalMonthlyVolume = latestProperties.reduce((sum, p) => sum + Number(p.price || 0), 0);

    return {
      latestProperties,
      latestLeases,
      latestApplications,
      verifiedCount,
      pendingCount,
      openReportsCount,
      totalMonthlyVolume
    };
  };

  const renderTabContent = () => {
    const {
      latestProperties,
      latestLeases,
      latestApplications,
      verifiedCount,
      pendingCount,
      openReportsCount,
      totalMonthlyVolume
    } = getCounts();

    if (activeTab === 'users') {
      const filteredUsers = adminState.users.filter((u) => {
        const matchesSearch =
          !userSearch ||
          u.name.toLowerCase().includes(userSearch) ||
          u.email.toLowerCase().includes(userSearch);
        const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
        return matchesSearch && matchesRole;
      });

      return `
        <div class="card card-body" style="margin-bottom:1.25rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap; margin-bottom:1rem;">
            <div>
              <h2 class="text-lg">User Account Management</h2>
              <p class="text-xs text-muted">Verify landlords, change account roles, or suspend suspicious accounts.</p>
            </div>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <input
                type="text"
                id="admin-user-search"
                class="form-control"
                style="min-width:210px;"
                placeholder="Search name or email..."
                value="${escapeHTML(userSearch)}"
              />
              <select id="admin-user-role-filter" class="form-control" style="width:auto;">
                <option value="all" ${userRoleFilter === 'all' ? 'selected' : ''}>All Roles</option>
                <option value="tenant" ${userRoleFilter === 'tenant' ? 'selected' : ''}>Tenants</option>
                <option value="landlord" ${userRoleFilter === 'landlord' ? 'selected' : ''}>Landlords</option>
                <option value="admin" ${userRoleFilter === 'admin' ? 'selected' : ''}>Admins</option>
              </select>
            </div>
          </div>

          <form id="admin-add-user-form" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap:0.65rem; padding:0.9rem; background:var(--bg-subtle, #f8fafc); border-radius:8px; margin-bottom:1.1rem;">
            <input type="text" name="name" class="form-control" placeholder="Full Name" required />
            <input type="email" name="email" class="form-control" placeholder="Email Address" required />
            <select name="role" class="form-control">
              <option value="tenant">Tenant</option>
              <option value="landlord">Landlord</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" class="btn btn-primary btn-sm">+ Add User</button>
          </form>

          <div style="overflow-x:auto;">
            <table style="width:100%; border-collapse:collapse; font-size:0.875rem;">
              <thead>
                <tr style="border-bottom:1px solid var(--border-subtle); text-align:left; color:var(--text-muted);">
                  <th style="padding:0.65rem;">User</th>
                  <th style="padding:0.65rem;">Role</th>
                  <th style="padding:0.65rem;">Verification</th>
                  <th style="padding:0.65rem;">Status</th>
                  <th style="padding:0.65rem; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredUsers
                  .map(
                    (u) => `
                  <tr style="border-bottom:1px solid var(--border-subtle);">
                    <td style="padding:0.75rem 0.65rem;">
                      <strong>${escapeHTML(u.name)}</strong><br />
                      <span class="text-xs text-muted">${escapeHTML(u.email)} • Joined ${escapeHTML(u.joinedAt || '2026')}</span>
                    </td>
                    <td style="padding:0.75rem 0.65rem;">
                      <select data-user-role="${escapeHTML(u.id)}" class="form-control" style="padding:0.3rem 0.5rem; font-size:0.8rem; width:auto;">
                        <option value="tenant" ${u.role === 'tenant' ? 'selected' : ''}>Tenant</option>
                        <option value="landlord" ${u.role === 'landlord' ? 'selected' : ''}>Landlord</option>
                        <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                      </select>
                    </td>
                    <td style="padding:0.75rem 0.65rem;">
                      <span class="badge ${u.verified ? 'badge-green' : ''}" style="${
                        u.verified ? '' : 'background:#fef3c7; color:#92400e;'
                      }">
                        ${u.verified ? '✓ ID Verified' : 'Unverified'}
                      </span>
                    </td>
                    <td style="padding:0.75rem 0.65rem;">
                      <span class="badge" style="${
                        u.status === 'active'
                          ? 'background:#dcfce7; color:#166534;'
                          : 'background:#fee2e2; color:#991b1b;'
                      }">
                        ${u.status === 'active' ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td style="padding:0.75rem 0.65rem; text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-outline btn-sm" data-toggle-verify-user="${escapeHTML(u.id)}">
                        ${u.verified ? 'Unverify' : 'Verify ID'}
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" data-toggle-status-user="${escapeHTML(u.id)}">
                        ${u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (activeTab === 'properties') {
      const filteredProperties = latestProperties.filter((p) => {
        if (propertyStatusFilter === 'verified') return Boolean(p.verified);
        if (propertyStatusFilter === 'pending') return !p.verified;
        return true;
      });

      return `
        <div class="card card-body">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap; margin-bottom:1rem;">
            <div>
              <h2 class="text-lg">Property Listing Review</h2>
              <p class="text-xs text-muted">Approve pending Naga City listings, flag unverified units, or remove policy-violating posts.</p>
            </div>
            <select id="admin-prop-filter" class="form-control" style="width:auto;">
              <option value="all" ${propertyStatusFilter === 'all' ? 'selected' : ''}>All Listings (${latestProperties.length})</option>
              <option value="verified" ${propertyStatusFilter === 'verified' ? 'selected' : ''}>Verified (${verifiedCount})</option>
              <option value="pending" ${propertyStatusFilter === 'pending' ? 'selected' : ''}>Pending Review (${pendingCount})</option>
            </select>
          </div>

          <div style="display:grid; gap:0.85rem;">
            ${
              filteredProperties.length === 0
                ? `<p class="text-sm text-muted">No property listings match this filter.</p>`
                : filteredProperties
                    .map(
                      (p) => `
                <div class="card card-body" style="padding:1rem; display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap;">
                  <div>
                    <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.25rem; flex-wrap:wrap;">
                      <strong class="text-base">${escapeHTML(p.title)}</strong>
                      <span class="badge ${p.verified ? 'badge-green' : ''}" style="${
                        p.verified ? '' : 'background:#fef3c7; color:#92400e;'
                      }">
                        ${p.verified ? '✓ Verified Live' : 'Pending Review'}
                      </span>
                      <span class="badge">${escapeHTML(p.type)}</span>
                    </div>
                    <p class="text-xs text-muted">
                      ${escapeHTML(p.location)} • Landlord: <strong>${escapeHTML(p.landlordName || 'Registered Landlord')}</strong> • ${formatPHP(p.price)}/mo
                    </p>
                  </div>

                  <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                    <a href="./property.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline btn-sm">Inspect</a>
                    <button type="button" class="btn btn-primary btn-sm" data-toggle-prop-verify="${escapeHTML(p.id)}">
                      ${p.verified ? 'Mark Pending' : 'Approve & Verify'}
                    </button>
                    <button type="button" class="btn btn-secondary btn-sm" style="color:#991b1b;" data-delete-prop="${escapeHTML(p.id)}">
                      Remove
                    </button>
                  </div>
                </div>
              `
                    )
                    .join('')
            }
          </div>
        </div>
      `;
    }

    if (activeTab === 'reports') {
      const filteredReports = adminState.reports.filter(
        (r) => reportStatusFilter === 'all' || r.status === reportStatusFilter
      );

      return `
        <div class="card card-body">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap; margin-bottom:1rem;">
            <div>
              <h2 class="text-lg">Handle Incident & Listing Reports</h2>
              <p class="text-xs text-muted">Investigate tenant/landlord complaints, log resolution notes, and close resolved tickets.</p>
            </div>
            <select id="admin-report-filter" class="form-control" style="width:auto;">
              <option value="all" ${reportStatusFilter === 'all' ? 'selected' : ''}>All Reports (${adminState.reports.length})</option>
              <option value="open" ${reportStatusFilter === 'open' ? 'selected' : ''}>Open</option>
              <option value="investigating" ${reportStatusFilter === 'investigating' ? 'selected' : ''}>Investigating</option>
              <option value="resolved" ${reportStatusFilter === 'resolved' ? 'selected' : ''}>Resolved</option>
              <option value="dismissed" ${reportStatusFilter === 'dismissed' ? 'selected' : ''}>Dismissed</option>
            </select>
          </div>

          <div style="display:grid; gap:0.9rem;">
            ${filteredReports
              .map(
                (r) => `
              <div class="card card-body" style="padding:1rem;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem; flex-wrap:wrap; margin-bottom:0.4rem;">
                  <div>
                    <span class="badge" style="margin-right:0.35rem; ${
                      r.priority === 'high'
                        ? 'background:#fee2e2; color:#991b1b;'
                        : r.priority === 'medium'
                        ? 'background:#fef3c7; color:#92400e;'
                        : 'background:#e2e8f0; color:#334155;'
                    }">
                      ${escapeHTML(r.priority.toUpperCase())} PRIORITY
                    </span>
                    <strong class="text-base">${escapeHTML(r.category)} — ${escapeHTML(r.targetTitle)}</strong>
                  </div>
                  <span class="badge ${r.status === 'resolved' ? 'badge-green' : ''}">
                    Status: ${escapeHTML(r.status.toUpperCase())}
                  </span>
                </div>

                <p class="text-sm text-secondary" style="margin-bottom:0.4rem;">${escapeHTML(r.description)}</p>
                <p class="text-xs text-muted" style="margin-bottom:0.75rem;">
                  Target: ${escapeHTML(r.targetType)} • Reported by: ${escapeHTML(r.reportedBy)} • Date: ${escapeHTML(r.createdAt)}
                </p>

                <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
                  <input
                    type="text"
                    class="form-control"
                    style="flex:1; min-width:220px;"
                    placeholder="Add admin resolution note..."
                    value="${escapeHTML(r.adminNote || '')}"
                    data-report-note="${escapeHTML(r.id)}"
                  />
                  <button type="button" class="btn btn-outline btn-sm" data-report-action="${escapeHTML(r.id)}" data-status="investigating">
                    Investigate
                  </button>
                  <button type="button" class="btn btn-primary btn-sm" data-report-action="${escapeHTML(r.id)}" data-status="resolved">
                    Mark Resolved
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm" data-report-action="${escapeHTML(r.id)}" data-status="dismissed">
                    Dismiss
                  </button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    }

    if (activeTab === 'settings') {
      const s = adminState.settings;
      return `
        <div class="card card-body" style="max-width: 720px;">
          <h2 class="text-lg" style="margin-bottom:0.25rem;">Platform Settings</h2>
          <p class="text-xs text-muted" style="margin-bottom:1.25rem;">Configure moderation defaults, verification rules, and public notices for LeaseBilis.</p>

          <form id="admin-settings-form">
            <div class="form-group">
              <label class="form-label" for="set-platform-name">Platform Display Name</label>
              <input id="set-platform-name" name="platformName" type="text" class="form-control" value="${escapeHTML(s.platformName)}" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="set-support-email">Support & Escalation Email</label>
              <input id="set-support-email" name="supportEmail" type="email" class="form-control" value="${escapeHTML(s.supportEmail)}" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="set-default-city">Primary Service Area</label>
              <input id="set-default-city" name="defaultCity" type="text" class="form-control" value="${escapeHTML(s.defaultCity)}" required />
            </div>

            <div class="form-group">
              <label class="form-label" for="set-banner">Site Announcement Notice</label>
              <input id="set-banner" name="announcementBanner" type="text" class="form-control" value="${escapeHTML(s.announcementBanner)}" />
            </div>

            <div style="display:grid; gap:0.65rem; margin:1rem 0 1.25rem;">
              <label style="display:flex; align-items:center; gap:0.6rem; font-size:0.875rem;">
                <input type="checkbox" name="requireListingApproval" ${s.requireListingApproval ? 'checked' : ''} />
                <span>Require administrator approval before new listings receive the Verified badge</span>
              </label>

              <label style="display:flex; align-items:center; gap:0.6rem; font-size:0.875rem;">
                <input type="checkbox" name="autoVerifyLandlords" ${s.autoVerifyLandlords ? 'checked' : ''} />
                <span>Auto-verify landlord profiles after government ID upload</span>
              </label>

              <label style="display:flex; align-items:center; gap:0.6rem; font-size:0.875rem;">
                <input type="checkbox" name="allowNewRegistrations" ${s.allowNewRegistrations ? 'checked' : ''} />
                <span>Allow new Tenant and Landlord account registrations</span>
              </label>

              <label style="display:flex; align-items:center; gap:0.6rem; font-size:0.875rem;">
                <input type="checkbox" name="maintenanceMode" ${s.maintenanceMode ? 'checked' : ''} />
                <span>Enable maintenance notice flag for scheduled updates</span>
              </label>
            </div>

            <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary">Save Settings</button>
              <button type="button" id="admin-reset-settings" class="btn btn-outline">Reset Defaults</button>
            </div>
          </form>
        </div>
      `;
    }

    // Default tab: 'overview' (View Reports & Platform Summary)
    return `
      <div class="grid-3" style="margin-bottom:1.25rem;">
        <div class="card card-body">
          <span class="text-xs text-muted">Registered Accounts</span>
          <h3 class="text-xl" style="margin:0.25rem 0;">${adminState.users.length} Users</h3>
          <p class="text-xs text-green">${adminState.users.filter((u) => u.verified).length} verified • ${adminState.users.filter((u) => u.status === 'suspended').length} suspended</p>
        </div>

        <div class="card card-body">
          <span class="text-xs text-muted">Property Listings</span>
          <h3 class="text-xl" style="margin:0.25rem 0;">${latestProperties.length} Units</h3>
          <p class="text-xs text-green">${verifiedCount} verified • ${pendingCount} pending review</p>
        </div>

        <div class="card card-body">
          <span class="text-xs text-muted">Moderation & Reports</span>
          <h3 class="text-xl" style="margin:0.25rem 0;">${openReportsCount} Active</h3>
          <p class="text-xs text-secondary">${adminState.reports.length} total reports logged • ${latestApplications.length} lease apps</p>
        </div>
      </div>

      <div class="card card-body">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap; margin-bottom:1rem;">
          <div>
            <h2 class="text-lg">Naga City Platform Summary Report</h2>
            <p class="text-xs text-muted">Live breakdown of listed monthly rent inventory (${formatPHP(totalMonthlyVolume)}/mo combined) and active leases (${latestLeases.length}).</p>
          </div>
          <button type="button" id="admin-export-csv" class="btn btn-primary btn-sm">Download CSV Report</button>
        </div>

        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; font-size:0.875rem;">
            <thead>
              <tr style="border-bottom:1px solid var(--border-subtle); text-align:left; color:var(--text-muted);">
                <th style="padding:0.6rem;">Unit Title</th>
                <th style="padding:0.6rem;">Location</th>
                <th style="padding:0.6rem;">Type</th>
                <th style="padding:0.6rem;">Monthly Rent</th>
                <th style="padding:0.6rem;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${latestProperties
                .map(
                  (p) => `
                <tr style="border-bottom:1px solid var(--border-subtle);">
                  <td style="padding:0.65rem;"><strong>${escapeHTML(p.title)}</strong></td>
                  <td style="padding:0.65rem;">${escapeHTML(p.location)}</td>
                  <td style="padding:0.65rem;">${escapeHTML(p.type)}</td>
                  <td style="padding:0.65rem;">${formatPHP(p.price)}</td>
                  <td style="padding:0.65rem;">
                    <span class="badge ${p.verified ? 'badge-green' : ''}">
                      ${p.verified ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  const initialCounts = getCounts();

  const rerender = () => {
    const { latestProperties, openReportsCount } = getCounts();
    const contentEl = container.querySelector('#admin-tab-content');
    if (contentEl) {
      contentEl.innerHTML = renderTabContent();
      bindTabEvents();
    }
    container.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      const tabKey = btn.dataset.adminTab;
      const isMatch = tabKey === activeTab;
      btn.classList.toggle('btn-primary', isMatch);
      btn.classList.toggle('btn-outline', !isMatch);

      if (tabKey === 'users') btn.textContent = `Manage Users (${adminState.users.length})`;
      if (tabKey === 'properties') btn.textContent = `Review Listings (${latestProperties.length})`;
      if (tabKey === 'reports') btn.textContent = `Handle Reports (${openReportsCount} Open)`;
    });
  };

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header" style="margin-bottom:1.25rem;">
          <div>
            <span class="badge badge-green" style="margin-bottom:0.4rem;">Administrator Console</span>
            <h1 class="text-xl">LeaseBilis Admin Portal</h1>
            <p class="text-sm text-muted">Signed in as ${escapeHTML(currentUser.name || 'Admin')} (${escapeHTML(currentUser.email)})</p>
          </div>
        </div>

        <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:1.25rem;">
          <button type="button" class="btn ${activeTab === 'overview' ? 'btn-primary' : 'btn-outline'} btn-sm" data-admin-tab="overview">
            View Reports & Overview
          </button>
          <button type="button" class="btn ${activeTab === 'users' ? 'btn-primary' : 'btn-outline'} btn-sm" data-admin-tab="users">
            Manage Users (${adminState.users.length})
          </button>
          <button type="button" class="btn ${activeTab === 'properties' ? 'btn-primary' : 'btn-outline'} btn-sm" data-admin-tab="properties">
            Review Listings (${initialCounts.latestProperties.length})
          </button>
          <button type="button" class="btn ${activeTab === 'reports' ? 'btn-primary' : 'btn-outline'} btn-sm" data-admin-tab="reports">
            Handle Reports (${initialCounts.openReportsCount} Open)
          </button>
          <button type="button" class="btn ${activeTab === 'settings' ? 'btn-primary' : 'btn-outline'} btn-sm" data-admin-tab="settings">
            Settings
          </button>
        </div>

        <div id="admin-tab-content">
          ${renderTabContent()}
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.adminTab;
      rerender();
    });
  });

  function bindTabEvents() {
    // Overview: Export CSV
    const exportBtn = container.querySelector('#admin-export-csv');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const rows = [
          ['ID', 'Title', 'Location', 'Type', 'MonthlyPricePHP', 'Verified', 'Landlord'],
          ...(store.getState().properties || []).map((p) => [
            p.id,
            `"${(p.title || '').replaceAll('"', '""')}"`,
            `"${(p.location || '').replaceAll('"', '""')}"`,
            p.type,
            p.price,
            p.verified ? 'Yes' : 'No',
            `"${(p.landlordName || '').replaceAll('"', '""')}"`
          ])
        ];
        const csv = rows.map((r) => r.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `leasebilis-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        showToast('Platform report exported as CSV.');
      });
    }

    // Users tab events
    const searchInput = container.querySelector('#admin-user-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        userSearch = e.target.value.trim().toLowerCase();
        rerender();
      });
    }

    const roleFilter = container.querySelector('#admin-user-role-filter');
    if (roleFilter) {
      roleFilter.addEventListener('change', (e) => {
        userRoleFilter = e.target.value;
        rerender();
      });
    }

    const addUserForm = container.querySelector('#admin-add-user-form');
    if (addUserForm) {
      addUserForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = (fd.get('name') || '').toString().trim();
        const email = (fd.get('email') || '').toString().trim();
        const role = (fd.get('role') || 'tenant').toString();

        if (adminState.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
          showToast('A user with this email already exists.', 'error');
          return;
        }

        adminState.users.unshift({
          id: `usr-${Date.now()}`,
          name,
          email,
          role,
          verified: role === 'admin',
          status: 'active',
          joinedAt: new Date().toISOString().slice(0, 10)
        });
        saveAdminState(adminState);
        showToast(`Added ${name} (${role}).`);
        rerender();
      });
    }

    container.querySelectorAll('[data-user-role]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const target = adminState.users.find((u) => u.id === sel.dataset.userRole);
        if (target) {
          target.role = sel.value;
          saveAdminState(adminState);
          showToast(`Updated ${target.name}'s role to ${sel.value}.`);
          rerender();
        }
      });
    });

    container.querySelectorAll('[data-toggle-verify-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = adminState.users.find((u) => u.id === btn.dataset.toggleVerifyUser);
        if (target) {
          target.verified = !target.verified;
          saveAdminState(adminState);
          showToast(`${target.name} ${target.verified ? 'verified' : 'marked unverified'}.`);
          rerender();
        }
      });
    });

    container.querySelectorAll('[data-toggle-status-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = adminState.users.find((u) => u.id === btn.dataset.toggleStatusUser);
        if (target) {
          target.status = target.status === 'active' ? 'suspended' : 'active';
          saveAdminState(adminState);
          showToast(`${target.name} is now ${target.status}.`);
          rerender();
        }
      });
    });

    // Properties tab events
    const propFilter = container.querySelector('#admin-prop-filter');
    if (propFilter) {
      propFilter.addEventListener('change', (e) => {
        propertyStatusFilter = e.target.value;
        rerender();
      });
    }

    container.querySelectorAll('[data-toggle-prop-verify]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const currentProps = [...(store.getState().properties || [])];
        const idx = currentProps.findIndex((p) => p.id === btn.dataset.togglePropVerify);
        if (idx !== -1) {
          currentProps[idx] = { ...currentProps[idx], verified: !currentProps[idx].verified };
          syncPropertiesToMainStore(currentProps);
          showToast(
            `${currentProps[idx].title} ${currentProps[idx].verified ? 'approved and verified' : 'set to pending review'}.`
          );
          rerender();
        }
      });
    });

    container.querySelectorAll('[data-delete-prop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const updatedProps = (store.getState().properties || []).filter(
          (p) => p.id !== btn.dataset.deleteProp
        );
        syncPropertiesToMainStore(updatedProps);
        showToast('Property listing removed.');
        rerender();
      });
    });

    // Reports tab events
    const reportFilter = container.querySelector('#admin-report-filter');
    if (reportFilter) {
      reportFilter.addEventListener('change', (e) => {
        reportStatusFilter = e.target.value;
        rerender();
      });
    }

    container.querySelectorAll('[data-report-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reportId = btn.dataset.reportAction;
        const nextStatus = btn.dataset.status;
        const noteInput = container.querySelector(`[data-report-note="${reportId}"]`);
        const target = adminState.reports.find((r) => r.id === reportId);

        if (target) {
          target.status = nextStatus;
          if (noteInput) target.adminNote = noteInput.value.trim();
          saveAdminState(adminState);
          showToast(`Report marked as ${nextStatus}.`);
          rerender();
        }
      });
    });

    // Settings tab events
    const settingsForm = container.querySelector('#admin-settings-form');
    if (settingsForm) {
      settingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        adminState.settings = {
          platformName: (fd.get('platformName') || '').toString().trim(),
          supportEmail: (fd.get('supportEmail') || '').toString().trim(),
          defaultCity: (fd.get('defaultCity') || '').toString().trim(),
          announcementBanner: (fd.get('announcementBanner') || '').toString().trim(),
          requireListingApproval: Boolean(fd.get('requireListingApproval')),
          autoVerifyLandlords: Boolean(fd.get('autoVerifyLandlords')),
          allowNewRegistrations: Boolean(fd.get('allowNewRegistrations')),
          maintenanceMode: Boolean(fd.get('maintenanceMode'))
        };
        saveAdminState(adminState);
        showToast('Platform settings saved.');
      });
    }

    const resetSettingsBtn = container.querySelector('#admin-reset-settings');
    if (resetSettingsBtn) {
      resetSettingsBtn.addEventListener('click', () => {
        adminState.settings = structuredClone(defaultAdminData.settings);
        saveAdminState(adminState);
        showToast('Platform settings restored to defaults.');
        rerender();
      });
    }
  }

  bindTabEvents();
});