import { store } from '../state/store.js';
import { formatPHP, getStatusBadgeClass, escapeHTML } from '../utils/formatters.js';
import { openAddListingModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { mountPage } from './common.js';

mountPage('landlord', (container) => {
  const { currentUser, applications = [], leases = [] } = store.getState();

  if (!currentUser?.isAuthenticated || (currentUser.role !== 'landlord' && currentUser.role !== 'admin')) {
    container.innerHTML = `
      <section class="page-section">
        <div class="container" style="max-width: 540px;">
          <div class="card card-body" style="text-align:center; padding:2.25rem;">
            <span class="badge badge-green" style="margin-bottom:0.75rem;">Landlord Workspace</span>
            <h1 class="text-xl" style="margin-bottom:0.5rem;">Landlord Access Required</h1>
            <p class="text-sm text-secondary" style="margin-bottom:1.5rem;">
              Sign in with a Landlord account to list properties in Naga City and manage tenant applications.
            </p>
            <div style="display:flex; gap:0.75rem; justify-content:center; flex-wrap:wrap;">
              <a href="./login.html" class="btn btn-primary">Sign In</a>
              <a href="./register.html?role=landlord" class="btn btn-secondary">Register as Landlord</a>
              <a href="./home.html" class="btn btn-outline">Back to Home</a>
            </div>
          </div>
        </div>
      </section>
    `;
    return;
  }

  const myProperties = store.getMyProperties();
  const myPropertyIds = new Set(myProperties.map((p) => p.id));
  const myPropertyTitles = new Set(myProperties.map((p) => (p.title || '').trim().toLowerCase()));

  const myApplications = applications.filter(
    (app) =>
      myPropertyIds.has(app.propertyId) ||
      myPropertyTitles.has((app.propertyTitle || '').trim().toLowerCase())
  );

  const pendingCount = myApplications.filter((a) =>
    ['Pending', 'Under Review'].includes(a.status)
  ).length;

  const estRevenue = myProperties.reduce((sum, p) => sum + Number(p.price || 0), 0);

  const activeLeasesCount = leases.filter(
    (l) =>
      myPropertyIds.has(l.propertyId) ||
      myPropertyTitles.has((l.propertyTitle || '').trim().toLowerCase())
  ).length;

  const occupancyRate =
    myProperties.length === 0
      ? 0
      : Math.min(100, Math.round((activeLeasesCount / myProperties.length) * 100));

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <div>
            <h1 class="text-2xl">Landlord Portal</h1>
            <p class="text-sm text-muted">Manage your Naga City rental portfolio, review tenant applications, and publish units.</p>
          </div>
          <button id="open-add-listing-btn" type="button" class="btn btn-primary">+ Add New Property</button>
        </div>

        <div class="grid-4" style="margin-bottom:1.5rem;">
          <div class="card stat-card">
            <span class="text-xs text-muted">Active Listings</span>
            <span class="stat-value">${myProperties.length}</span>
          </div>
          <div class="card stat-card">
            <span class="text-xs text-muted">Pending Applications</span>
            <span class="stat-value">${pendingCount}</span>
          </div>
          <div class="card stat-card">
            <span class="text-xs text-muted">Est. Monthly Portfolio</span>
            <span class="stat-value">${formatPHP(estRevenue)}</span>
          </div>
          <div class="card stat-card">
            <span class="text-xs text-muted">Occupancy Rate</span>
            <span class="stat-value">${occupancyRate}%</span>
          </div>
        </div>

        <div class="card" style="margin-bottom:1.5rem;">
          <div class="card-body" style="padding-bottom:0.5rem;">
            <h2 class="text-lg">Incoming Tenant Applications</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Property</th>
                  <th>Move-In</th>
                  <th>Term</th>
                  <th>Status</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                ${
                  myApplications.length === 0
                    ? `
                  <tr>
                    <td colspan="6" style="text-align:center; padding:1.5rem; color:var(--text-muted);">
                      No incoming tenant applications yet. Applications for your properties will appear here.
                    </td>
                  </tr>
                `
                    : myApplications
                        .map(
                          (app) => `
                  <tr>
                    <td><strong>${escapeHTML(app.applicantName)}</strong></td>
                    <td>${escapeHTML(app.propertyTitle)}</td>
                    <td>${app.moveInDate}</td>
                    <td>${app.termMonths} mos</td>
                    <td><span class="badge ${getStatusBadgeClass(app.status)}">${escapeHTML(app.status)}</span></td>
                    <td>
                      <div style="display:flex; gap:0.4rem;">
                        <button type="button" class="btn btn-sm btn-primary" data-app-decision="Approved" data-app-id="${app.id}">Approve</button>
                        <button type="button" class="btn btn-sm btn-danger" data-app-decision="Declined" data-app-id="${app.id}">Decline</button>
                      </div>
                    </td>
                  </tr>
                `
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-body" style="padding-bottom:0.5rem;">
            <h2 class="text-lg">Managed Properties</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Unit</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Monthly Rent</th>
                  <th>Verification</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${
                  myProperties.length === 0
                    ? `
                  <tr>
                    <td colspan="6" style="text-align:center; padding:1.5rem; color:var(--text-muted);">
                      You haven't listed any properties yet. Click <strong>+ Add New Property</strong> above to publish your first unit.
                    </td>
                  </tr>
                `
                    : myProperties
                        .map(
                          (p) => `
                  <tr>
                    <td><strong>${escapeHTML(p.title)}</strong></td>
                    <td>${escapeHTML(p.location)}</td>
                    <td>${escapeHTML(p.type)}</td>
                    <td><strong>${formatPHP(p.price)}</strong></td>
                    <td><span class="badge ${p.verified ? 'badge-green' : 'badge-amber'}">${p.verified ? 'Verified' : 'Pending Review'}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <a href="./property.html?id=${encodeURIComponent(p.id)}" class="btn btn-sm btn-outline">View</a>
                      <button type="button" class="btn btn-sm btn-danger" data-remove-my-prop="${escapeHTML(p.id)}">Remove</button>
                    </td>
                  </tr>
                `
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  `;

  container.querySelector('#open-add-listing-btn').addEventListener('click', openAddListingModal);

  container.querySelectorAll('[data-app-decision]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const status = btn.dataset.appDecision;
      store.updateApplicationStatus(btn.dataset.appId, status);
      showToast(`Application marked as ${status}.`);
    });
  });

  container.querySelectorAll('[data-remove-my-prop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.removeProperty(btn.dataset.removeMyProp);
      showToast('Property removed from your listings.');
    });
  });
});
