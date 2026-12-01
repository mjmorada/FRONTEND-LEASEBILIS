import { store } from '../state/store.js';
import { formatPHP, getStatusBadgeClass, escapeHTML } from '../utils/formatters.js';
import { openAddListingModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { mountPage } from './common.js';

mountPage('landlord', (container) => {
  const { properties, applications } = store.getState();
  const pendingCount = applications.filter((a) => ['Pending', 'Under Review'].includes(a.status)).length;
  const estRevenue = properties.slice(0, 4).reduce((sum, p) => sum + p.price, 0);

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <div>
            <h1 class="text-2xl">Landlord Portal</h1>
            <p class="text-sm text-muted">Manage your rental portfolio, review tenant applications, and publish units.</p>
          </div>
          <button id="open-add-listing-btn" type="button" class="btn btn-primary">+ Add New Property</button>
        </div>

        <div class="grid-4" style="margin-bottom:1.5rem;">
          <div class="card stat-card">
            <span class="text-xs text-muted">Active Listings</span>
            <span class="stat-value">${properties.length}</span>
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
            <span class="stat-value">92%</span>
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
                ${applications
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
                  .join('')}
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
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${properties
                  .map(
                    (p) => `
                  <tr>
                    <td><strong>${escapeHTML(p.title)}</strong></td>
                    <td>${escapeHTML(p.location)}</td>
                    <td>${escapeHTML(p.type)}</td>
                    <td><strong>${formatPHP(p.price)}</strong></td>
                    <td><span class="badge ${p.verified ? 'badge-green' : 'badge-amber'}">${p.verified ? 'Verified' : 'Pending'}</span></td>
                    <td><a href="./property.html?id=${encodeURIComponent(p.id)}" class="text-xs font-semibold text-green">View →</a></td>
                  </tr>
                `
                  )
                  .join('')}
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
});
