import { store } from '../state/store.js';
import { formatPHP, getStatusBadgeClass, escapeHTML } from '../utils/formatters.js';
import { renderPropertyCard } from '../components/propertyCard.js';
import { openPaymentModal, openContractModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { mountPage } from './common.js';

function renderTenantLeaseBadge(status) {
  const safeStatus = status || 'Active';
  if (safeStatus === 'Terminated') {
    return `<span class="badge" style="background:#fee2e2; color:#991b1b;">Terminated</span>`;
  }
  if (safeStatus === 'Move-Out Requested') {
    return `<span class="badge badge-amber">Move-Out Requested</span>`;
  }
  return `<span class="badge ${getStatusBadgeClass(safeStatus)}">${escapeHTML(safeStatus)}</span>`;
}

mountPage('leases', (container) => {
  const {
    currentUser,
    leases = [],
    applications = [],
    payments = [],
    favorites = [],
    properties = [],
    activeLeasesTab
  } = store.getState();

  if (!currentUser?.isAuthenticated) {
    container.innerHTML = `
      <section class="page-section">
        <div class="container" style="max-width: 540px;">
          <div class="card card-body" style="text-align:center; padding:2.25rem;">
            <span class="badge badge-green" style="margin-bottom:0.75rem;">Tenant Portal</span>
            <h1 class="text-xl" style="margin-bottom:0.5rem;">Sign In to View Your Leases</h1>
            <p class="text-sm text-secondary" style="margin-bottom:1.5rem;">
              Sign in with your Tenant account to track rental applications, view active lease agreements, and pay monthly rent.
            </p>
            <div style="display:flex; gap:0.75rem; justify-content:center; flex-wrap:wrap;">
              <a href="./login.html" class="btn btn-primary">Sign In</a>
              <a href="./register.html?role=tenant" class="btn btn-secondary">Create Account</a>
              <a href="./explore.html" class="btn btn-outline">Explore Units</a>
            </div>
          </div>
        </div>
      </section>
    `;
    return;
  }

  const userEmail = (currentUser.email || '').trim().toLowerCase();
  const userName = (currentUser.name || '').trim().toLowerCase();

  const belongsToCurrentTenant = (itemEmail, itemName) => {
    if (itemEmail) {
      return itemEmail.trim().toLowerCase() === userEmail;
    }
    if (itemName && userName) {
      return itemName.trim().toLowerCase() === userName;
    }
    return userEmail === 'demo@leasebilis.ph';
  };

  const myLeases = leases.filter((l) => belongsToCurrentTenant(l.tenantEmail, l.tenantName));
  const myApplications = applications.filter((a) =>
    belongsToCurrentTenant(a.applicantEmail, a.applicantName)
  );
  const myPayments = payments.filter((p) =>
    belongsToCurrentTenant(p.tenantEmail, p.tenantName)
  );
  const savedProperties = properties.filter((p) => favorites.includes(p.id));

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <div>
            <h1 class="text-2xl">My Leases & Payments</h1>
            <p class="text-sm text-muted">Manage active contracts, track applications, and settle monthly rent.</p>
          </div>
          <a href="./explore.html" class="btn btn-primary">Find Another Unit</a>
        </div>

        <div class="tabs">
          <button type="button" class="tab-btn ${activeLeasesTab === 'leases' ? 'active' : ''}" data-tab="leases">My Leases (${myLeases.length})</button>
          <button type="button" class="tab-btn ${activeLeasesTab === 'applications' ? 'active' : ''}" data-tab="applications">Applications (${myApplications.length})</button>
          <button type="button" class="tab-btn ${activeLeasesTab === 'payments' ? 'active' : ''}" data-tab="payments">Payments (${myPayments.length})</button>
          <button type="button" class="tab-btn ${activeLeasesTab === 'saved' ? 'active' : ''}" data-tab="saved">Saved Units (${savedProperties.length})</button>
        </div>

        <div id="leases-tab-content"></div>
      </div>
    </section>
  `;

  const tabContent = container.querySelector('#leases-tab-content');

  if (activeLeasesTab === 'leases') {
    tabContent.innerHTML =
      myLeases.length === 0
        ? `
          <div class="card card-body" style="text-align:center; padding:2.5rem;">
            <h3 class="text-lg" style="margin-bottom:0.35rem;">No Active Leases Yet</h3>
            <p class="text-sm text-muted" style="margin-bottom:1.25rem;">
              Once a landlord approves your rental application, your active lease agreement will appear here automatically.
            </p>
            <a href="./explore.html" class="btn btn-primary btn-sm">Browse Available Units</a>
          </div>
        `
        : `
          <div class="grid-2">
            ${myLeases
              .map((l) => {
                const status = l.status || 'Active';
                const isTerminated = status === 'Terminated';
                const isActive = status === 'Active';

                return `
              <div class="card card-body">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.75rem;">
                  <div>
                    ${renderTenantLeaseBadge(status)}
                    <h3 class="text-lg" style="margin-top:0.4rem;">${escapeHTML(l.propertyTitle)}</h3>
                    <p class="text-xs text-muted">Landlord: ${escapeHTML(l.landlordName || 'Verified Landlord')}</p>
                  </div>
                  <strong class="text-lg ${isTerminated ? 'text-muted' : 'text-green'}">${formatPHP(l.monthlyRent)}/mo</strong>
                </div>
                <p class="text-sm text-secondary" style="margin-bottom:1rem;">
                  Term: <strong>${escapeHTML(l.startDate || '—')}</strong> to <strong>${escapeHTML(l.endDate || '—')}</strong><br/>
                  ${
                    isTerminated
                      ? `Status: <strong>Deactivated on ${escapeHTML(l.endedAt || l.endDate || '—')}</strong>`
                      : `Next Rent Due: <strong>${escapeHTML(l.nextDueDate || l.startDate || '—')}</strong>`
                  }
                </p>
                <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
                  <button type="button" class="btn btn-primary btn-sm" data-view-contract="${escapeHTML(l.id)}">View Digital Contract</button>
                  ${
                    !isTerminated
                      ? `<button type="button" class="btn btn-secondary btn-sm" data-tab-jump="payments">Go to Billing</button>`
                      : ''
                  }
                  ${
                    isActive
                      ? `<button type="button" class="btn btn-outline btn-sm" data-request-moveout="${escapeHTML(l.id)}">Request Early Move-Out</button>`
                      : ''
                  }
                </div>
              </div>
            `;
              })
              .join('')}
          </div>
        `;
  } else if (activeLeasesTab === 'applications') {
    tabContent.innerHTML = `
      <div class="card table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Property</th>
              <th>Move-In Date</th>
              <th>Term</th>
              <th>Monthly Rent</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${
              myApplications.length === 0
                ? `
              <tr>
                <td colspan="5" style="text-align:center; padding:1.5rem; color:var(--text-muted);">
                  No rental applications submitted yet.
                </td>
              </tr>
            `
                : myApplications
                    .map(
                      (a) => `
              <tr>
                <td><strong>${escapeHTML(a.propertyTitle)}</strong></td>
                <td>${escapeHTML(a.moveInDate)}</td>
                <td>${a.termMonths} months</td>
                <td>${formatPHP(a.monthlyRent)}</td>
                <td><span class="badge ${getStatusBadgeClass(a.status)}">${escapeHTML(a.status)}</span></td>
              </tr>
            `
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    `;
  } else if (activeLeasesTab === 'payments') {
    tabContent.innerHTML = `
      <div class="card table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Billing Period</th>
              <th>Property</th>
              <th>Due Date</th>
              <th>Amount</th>
              <th>Method</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${
              myPayments.length === 0
                ? `
              <tr>
                <td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);">
                  No billing records yet. Rent invoices appear once a lease is activated.
                </td>
              </tr>
            `
                : myPayments
                    .map(
                      (p) => `
              <tr>
                <td><strong>${escapeHTML(p.period || p.description || 'Monthly Rent')}</strong></td>
                <td>${escapeHTML(p.propertyTitle)}</td>
                <td>${escapeHTML(p.dueDate || '—')}</td>
                <td><strong>${formatPHP(p.amount)}</strong></td>
                <td>${escapeHTML(p.method || '—')}</td>
                <td><span class="badge ${getStatusBadgeClass(p.status)}">${escapeHTML(p.status)}</span></td>
                <td>
                  ${
                    p.status !== 'Paid'
                      ? `<button type="button" class="btn btn-primary btn-sm" data-pay-bill="${escapeHTML(p.id)}">Pay Now</button>`
                      : '<span class="text-xs text-muted">Receipt Ready</span>'
                  }
                </td>
              </tr>
            `
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    `;
  } else {
    tabContent.innerHTML =
      savedProperties.length > 0
        ? `<div class="grid-3">${savedProperties
            .map((p) => renderPropertyCard(p, true))
            .join('')}</div>`
        : `<div class="card card-body" style="text-align:center; padding:2.5rem;">
            <p class="text-sm text-muted">You haven't saved any properties yet.</p>
          </div>`;
  }

  container.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => store.setActiveLeasesTab(btn.dataset.tab));
  });

  container.querySelectorAll('[data-tab-jump]').forEach((btn) => {
    btn.addEventListener('click', () => store.setActiveLeasesTab(btn.dataset.tabJump));
  });

  container.querySelectorAll('[data-pay-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const payment = myPayments.find((p) => p.id === btn.dataset.payBill);
      if (payment) openPaymentModal(payment);
    });
  });

  container.querySelectorAll('[data-view-contract]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lease = myLeases.find((l) => l.id === btn.dataset.viewContract);
      if (lease) {
        openContractModal({
          ...lease,
          nextDueDate: lease.nextDueDate || lease.startDate
        });
      }
    });
  });

  container.querySelectorAll('[data-request-moveout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const leaseId = btn.dataset.requestMoveout;
      store.requestMoveOut(leaseId);
      showToast('Early move-out request sent to the landlord.');
    });
  });
});