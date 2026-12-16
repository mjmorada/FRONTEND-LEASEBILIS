import { store } from '../state/store.js';
import { formatPHP, getStatusBadgeClass, escapeHTML } from '../utils/formatters.js';
import { renderPropertyCard } from '../components/propertyCard.js';
import { openPaymentModal, openContractModal } from '../components/modal.js';
import { mountPage } from './common.js';

mountPage('leases', (container) => {
  const { leases, applications, payments, favorites, properties, activeLeasesTab } = store.getState();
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
          <button type="button" class="tab-btn ${activeLeasesTab === 'leases' ? 'active' : ''}" data-tab="leases">Active Leases (${leases.length})</button>
          <button type="button" class="tab-btn ${activeLeasesTab === 'applications' ? 'active' : ''}" data-tab="applications">Applications (${applications.length})</button>
          <button type="button" class="tab-btn ${activeLeasesTab === 'payments' ? 'active' : ''}" data-tab="payments">Payments (${payments.length})</button>
          <button type="button" class="tab-btn ${activeLeasesTab === 'saved' ? 'active' : ''}" data-tab="saved">Saved Units (${savedProperties.length})</button>
        </div>

        <div id="leases-tab-content"></div>
      </div>
    </section>
  `;

  const tabContent = container.querySelector('#leases-tab-content');

  if (activeLeasesTab === 'leases') {
    tabContent.innerHTML = `
      <div class="grid-2">
        ${leases
          .map(
            (l) => `
          <div class="card card-body">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.75rem;">
              <div>
                <span class="badge ${getStatusBadgeClass(l.status)}">${escapeHTML(l.status)}</span>
                <h3 class="text-lg" style="margin-top:0.4rem;">${escapeHTML(l.propertyTitle)}</h3>
                <p class="text-xs text-muted">Landlord: ${escapeHTML(l.landlordName)}</p>
              </div>
              <strong class="text-lg text-green">${formatPHP(l.monthlyRent)}/mo</strong>
            </div>
            <p class="text-sm text-secondary" style="margin-bottom:1rem;">
              Term: <strong>${l.startDate}</strong> to <strong>${l.endDate}</strong><br/>
              Next Rent Due: <strong>${l.nextDueDate}</strong>
            </p>
            <div style="display:flex; gap:0.6rem;">
              <button type="button" class="btn btn-primary btn-sm" data-view-contract="${l.id}">View Digital Contract</button>
              <button type="button" class="btn btn-secondary btn-sm" data-tab-jump="payments">Go to Billing</button>
            </div>
          </div>
        `
          )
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
            ${applications
              .map(
                (a) => `
              <tr>
                <td><strong>${escapeHTML(a.propertyTitle)}</strong></td>
                <td>${a.moveInDate}</td>
                <td>${a.termMonths} months</td>
                <td>${formatPHP(a.monthlyRent)}</td>
                <td><span class="badge ${getStatusBadgeClass(a.status)}">${escapeHTML(a.status)}</span></td>
              </tr>
            `
              )
              .join('')}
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
            ${payments
              .map(
                (p) => `
              <tr>
                <td><strong>${escapeHTML(p.period)}</strong></td>
                <td>${escapeHTML(p.propertyTitle)}</td>
                <td>${p.dueDate}</td>
                <td><strong>${formatPHP(p.amount)}</strong></td>
                <td>${escapeHTML(p.method)}</td>
                <td><span class="badge ${getStatusBadgeClass(p.status)}">${escapeHTML(p.status)}</span></td>
                <td>
                  ${
                    p.status !== 'Paid'
                      ? `<button type="button" class="btn btn-primary btn-sm" data-pay-bill="${p.id}">Pay Now</button>`
                      : '<span class="text-xs text-muted">Receipt Ready</span>'
                  }
                </td>
              </tr>
            `
              )
              .join('')}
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
      const payment = payments.find((p) => p.id === btn.dataset.payBill);
      if (payment) openPaymentModal(payment);
    });
  });

  container.querySelectorAll('[data-view-contract]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lease = leases.find((l) => l.id === btn.dataset.viewContract);
      if (lease) openContractModal(lease);
    });
  });
});
