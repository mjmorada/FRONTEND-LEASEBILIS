import { store } from '../state/store.js';
import { formatPHP, getStatusBadgeClass, escapeHTML } from '../utils/formatters.js';
import { openAddListingModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { mountPage } from './common.js';

const APP_STORAGE_KEY = 'leasebilis_mpa_state_v7';

let pendingOwnerEmail = null;
let knownPropertyIdsBeforeAdd = null;

function renderLeaseStatusBadge(status) {
  const safeStatus = status || 'Active';
  if (safeStatus === 'Terminated') {
    return `<span class="badge" style="background:#fee2e2; color:#991b1b;">Terminated</span>`;
  }
  if (safeStatus === 'Move-Out Requested') {
    return `<span class="badge badge-amber">Move-Out Requested</span>`;
  }
  return `<span class="badge ${getStatusBadgeClass(safeStatus)}">${escapeHTML(safeStatus)}</span>`;
}

function openDeactivateLeaseModal(lease, onConfirm) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot || !lease) return;

  modalRoot.innerHTML = `
    <div class="card" style="max-width: 480px; width: 92%; margin: auto;">
      <div class="card-body" style="padding: 1.5rem;">
        <span class="badge" style="background:#fee2e2; color:#991b1b; margin-bottom:0.5rem;">Early Move-Out / Termination</span>
        <h2 class="text-xl" style="margin-bottom:0.4rem;">Deactivate Lease Agreement?</h2>
        <p class="text-sm text-secondary" style="margin-bottom:1rem;">
          Ending contract <strong>${escapeHTML(lease.contractNumber || lease.id.toUpperCase())}</strong> for <strong>${escapeHTML(lease.tenantName || 'Tenant')}</strong> on <strong>${escapeHTML(lease.propertyTitle)}</strong> will mark the lease as <strong>Terminated</strong> and make the property <strong>Available</strong> again in Explore.
        </p>

        <div class="form-group" style="margin-bottom:1.25rem;">
          <label class="form-label" for="deactivate-reason-select">Reason for Deactivation</label>
          <select id="deactivate-reason-select" class="form-control">
            <option value="Tenant requested early move-out (Mutual Agreement)">Tenant requested early move-out (Mutual Agreement)</option>
            <option value="Lease contract completed early">Lease contract completed early</option>
            <option value="Breach of lease agreement">Breach of lease agreement</option>
          </select>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:0.6rem;">
          <button type="button" id="cancel-deactivate-btn" class="btn btn-sm btn-outline">Cancel</button>
          <button type="button" id="confirm-deactivate-btn" class="btn btn-sm btn-danger">Deactivate Lease</button>
        </div>
      </div>
    </div>
  `;

  modalRoot.classList.remove('hidden');
  modalRoot.setAttribute('aria-hidden', 'false');

  const closeModal = () => {
    modalRoot.classList.add('hidden');
    modalRoot.setAttribute('aria-hidden', 'true');
    modalRoot.innerHTML = '';
  };

  modalRoot.querySelector('#cancel-deactivate-btn')?.addEventListener('click', closeModal);
  modalRoot.querySelector('#confirm-deactivate-btn')?.addEventListener('click', () => {
    const reason =
      modalRoot.querySelector('#deactivate-reason-select')?.value ||
      'Early Move-Out / Mutual Termination';
    closeModal();
    onConfirm(reason);
  });
  modalRoot.onclick = (e) => {
    if (e.target === modalRoot) closeModal();
  };
}

function openLeaseAgreementModal(lease, linkedPayment = null) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot || !lease) return;

  const contractNo = lease.contractNumber || lease.id.toUpperCase();
  const depositMonths = Number(lease.depositMonths ?? 2);
  const advanceMonths = Number(lease.advanceMonths ?? 1);
  const monthlyRent = Number(lease.monthlyRent || 0);
  const moveInTotal = monthlyRent * (depositMonths + advanceMonths);
  const isTerminated = lease.status === 'Terminated';

  modalRoot.innerHTML = `
    <div class="card" style="max-width: 640px; width: 94%; max-height: 90vh; overflow-y: auto; margin: auto;">
      <div class="card-body" style="padding: 1.5rem;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; border-bottom:1px solid var(--border-subtle); padding-bottom:1rem; margin-bottom:1rem;">
          <div>
            ${
              isTerminated
                ? `<span class="badge" style="background:#fee2e2; color:#991b1b; margin-bottom:0.4rem;">Terminated Lease Agreement</span>`
                : `<span class="badge badge-green" style="margin-bottom:0.4rem;">Active Digital Lease Agreement</span>`
            }
            <h2 class="text-xl" style="margin:0;">Residential Lease Contract</h2>
            <p class="text-xs text-muted" style="margin-top:0.2rem;">Contract No: <strong>${escapeHTML(contractNo)}</strong></p>
          </div>
          <button type="button" id="close-lease-modal-btn" class="btn btn-sm btn-outline">Close</button>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:1rem; margin-bottom:1rem;">
          <div class="card" style="padding:0.85rem; background:var(--surface-subtle, #f8fafc);">
            <span class="text-xs text-muted">LANDLORD (LESSOR)</span><br />
            <strong>${escapeHTML(lease.landlordName || 'Verified Landlord')}</strong>
            ${lease.landlordEmail ? `<div class="text-xs text-muted">${escapeHTML(lease.landlordEmail)}</div>` : ''}
          </div>
          <div class="card" style="padding:0.85rem; background:var(--surface-subtle, #f8fafc);">
            <span class="text-xs text-muted">TENANT (LESSEE)</span><br />
            <strong>${escapeHTML(lease.tenantName || 'Tenant')}</strong>
            ${lease.tenantEmail ? `<div class="text-xs text-muted">${escapeHTML(lease.tenantEmail)}</div>` : ''}
          </div>
        </div>

        <div class="card" style="padding:1rem; margin-bottom:1rem;">
          <div style="margin-bottom:0.75rem;">
            <span class="text-xs text-muted">LEASED PREMISES</span><br />
            <strong>${escapeHTML(lease.propertyTitle)}</strong>
            ${lease.location ? `<div class="text-xs text-muted">${escapeHTML(lease.location)}</div>` : ''}
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.75rem; border-top:1px solid var(--border-subtle); padding-top:0.75rem;">
            <div>
              <span class="text-xs text-muted">Lease Term</span><br />
              <strong>${escapeHTML(String(lease.termMonths || 12))} Months</strong>
            </div>
            <div>
              <span class="text-xs text-muted">Start Date</span><br />
              <strong>${escapeHTML(lease.startDate || '—')}</strong>
            </div>
            <div>
              <span class="text-xs text-muted">${isTerminated ? 'Deactivated Date' : 'End Date'}</span><br />
              <strong>${escapeHTML((isTerminated ? lease.endedAt : lease.endDate) || '—')}</strong>
            </div>
            <div>
              <span class="text-xs text-muted">Monthly Rent</span><br />
              <strong class="text-green">${formatPHP(monthlyRent)}</strong>
            </div>
          </div>

          ${
            linkedPayment
              ? `
            <div style="margin-top:0.75rem; padding-top:0.75rem; border-top:1px solid var(--border-subtle); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
              <span class="text-xs text-muted">Rent Payment Status:</span>
              ${
                linkedPayment.status === 'Paid'
                  ? `<span class="badge badge-green">✓ Paid via ${escapeHTML(linkedPayment.method || 'Online')}</span>`
                  : `<span class="badge badge-amber">Due (${formatPHP(linkedPayment.amount)})</span>`
              }
            </div>
          `
              : ''
          }
        </div>

        <div class="text-xs text-secondary" style="line-height:1.6; margin-bottom:1.25rem;">
          <p style="margin-bottom:0.5rem;">
            <strong>1. Payment & Move-In Terms:</strong> Lessee agrees to pay <strong>${formatPHP(monthlyRent)}</strong> monthly, with ${depositMonths} month(s) security deposit and ${advanceMonths} month(s) advance rent (${formatPHP(moveInTotal)} initial move-in settlement).
          </p>
          <p style="margin-bottom:0.5rem;">
            <strong>2. Care of Premises:</strong> Lessee shall maintain the unit in good condition and comply with building rules in Naga City throughout the lease term.
          </p>
          <p style="margin:0;">
            <strong>3. Execution & Termination:</strong> Approved via LeaseBilis on <strong>${escapeHTML(lease.signedAt || lease.startDate || 'Today')}</strong>.${
              isTerminated
                ? ` Deactivated on <strong>${escapeHTML(lease.endedAt || 'Today')}</strong> (${escapeHTML(lease.terminationReason || 'Early Move-Out')}).`
                : ' Both Lessor and Lessee hold active copies in their respective portals.'
            }
          </p>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; border-top:1px solid var(--border-subtle); padding-top:0.85rem;">
          ${renderLeaseStatusBadge(lease.status || 'Active')}
          <button type="button" id="confirm-lease-modal-btn" class="btn btn-sm btn-primary">Done</button>
        </div>
      </div>
    </div>
  `;

  modalRoot.classList.remove('hidden');
  modalRoot.setAttribute('aria-hidden', 'false');

  const closeModal = () => {
    modalRoot.classList.add('hidden');
    modalRoot.setAttribute('aria-hidden', 'true');
    modalRoot.innerHTML = '';
  };

  modalRoot.querySelector('#close-lease-modal-btn')?.addEventListener('click', closeModal);
  modalRoot.querySelector('#confirm-lease-modal-btn')?.addEventListener('click', closeModal);
  modalRoot.onclick = (e) => {
    if (e.target === modalRoot) closeModal();
  };
}

mountPage('landlord', (container) => {
  const {
    currentUser,
    properties = [],
    applications = [],
    leases = [],
    payments = []
  } = store.getState();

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

  // Tag newly added properties from the modal with the signed-in landlord's email
  if (pendingOwnerEmail && knownPropertyIdsBeforeAdd) {
    let updated = false;
    properties.forEach((p) => {
      if (!knownPropertyIdsBeforeAdd.has(p.id) && !p.landlordEmail) {
        p.landlordEmail = pendingOwnerEmail;
        if (!p.landlordName && currentUser.name) {
          p.landlordName = currentUser.name;
        }
        updated = true;
      }
    });

    if (updated) {
      knownPropertyIdsBeforeAdd = new Set(properties.map((p) => p.id));
      try {
        const raw = localStorage.getItem(APP_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.properties = properties;
          localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(parsed));
        }
      } catch (err) {
        console.error('Failed to save property owner metadata:', err);
      }
    }
  }

  const ownerEmail = (currentUser.email || '').trim().toLowerCase();
  const ownerName = (currentUser.name || '').trim().toLowerCase();

  const myProperties = properties.filter((p) => {
    if (p.landlordEmail) {
      return p.landlordEmail.trim().toLowerCase() === ownerEmail;
    }
    if (p.landlordName && ownerName) {
      return p.landlordName.trim().toLowerCase() === ownerName;
    }
    return false;
  });

  const myPropertyIds = new Set(myProperties.map((p) => String(p.id)));
  const myPropertyTitles = new Set(myProperties.map((p) => (p.title || '').trim().toLowerCase()));

  const myApplications = applications.filter(
    (app) =>
      myPropertyIds.has(String(app.propertyId)) ||
      myPropertyTitles.has((app.propertyTitle || '').trim().toLowerCase())
  );

  const myLeases = leases.filter((l) => {
    if (l.landlordEmail && ownerEmail) {
      return l.landlordEmail.trim().toLowerCase() === ownerEmail;
    }
    return (
      myPropertyIds.has(String(l.propertyId)) ||
      myPropertyTitles.has((l.propertyTitle || '').trim().toLowerCase())
    );
  });

  const myLeaseIds = new Set(myLeases.map((l) => String(l.id)));

  const myPayments = payments.filter((pay) => {
    if (pay.landlordEmail && ownerEmail) {
      return pay.landlordEmail.trim().toLowerCase() === ownerEmail;
    }
    if (pay.leaseId && myLeaseIds.has(String(pay.leaseId))) {
      return true;
    }
    return (
      myPropertyIds.has(String(pay.propertyId)) ||
      myPropertyTitles.has((pay.propertyTitle || '').trim().toLowerCase())
    );
  });

  const findPaymentForLease = (lease) => {
    const byLease = myPayments.find((p) => String(p.leaseId) === String(lease.id));
    if (byLease) return byLease;

    const leaseTenant = (lease.tenantEmail || lease.tenantName || '').trim().toLowerCase();
    const leaseTitle = (lease.propertyTitle || '').trim().toLowerCase();

    const matching = myPayments.filter((p) => {
      const payTenant = (p.tenantEmail || p.tenantName || '').trim().toLowerCase();
      const payTitle = (p.propertyTitle || '').trim().toLowerCase();
      return payTitle === leaseTitle && (!leaseTenant || !payTenant || payTenant === leaseTenant);
    });

    return matching.find((p) => p.status === 'Paid') || matching[0] || null;
  };

  const pendingCount = myApplications.filter((a) =>
    ['Pending', 'Under Review'].includes(a.status)
  ).length;

  const estRevenue = myProperties.reduce((sum, p) => sum + Number(p.price || 0), 0);

  const activeLeasesCount = myLeases.filter((l) =>
    ['Active', 'Move-Out Requested'].includes(l.status || 'Active')
  ).length;

  const occupancyRate =
    myProperties.length === 0
      ? 0
      : Math.min(100, Math.round((activeLeasesCount / myProperties.length) * 100));

  const checkPropertyAvailable = (prop) => {
    if (typeof store.isPropertyAvailable === 'function') {
      return store.isPropertyAvailable(prop);
    }
    return prop.available !== false && prop.status !== 'Leased';
  };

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
                        .map((app) => {
                          const linkedLease = myLeases.find((l) => l.applicationId === app.id);
                          const isApproved = app.status === 'Approved' || app.status === 'Accepted';

                          return `
                  <tr>
                    <td>
                      <strong>${escapeHTML(app.applicantName)}</strong>
                      ${app.applicantEmail ? `<div class="text-xs text-muted">${escapeHTML(app.applicantEmail)}</div>` : ''}
                    </td>
                    <td>${escapeHTML(app.propertyTitle)}</td>
                    <td>${escapeHTML(app.moveInDate)}</td>
                    <td>${app.termMonths} mos</td>
                    <td><span class="badge ${getStatusBadgeClass(app.status)}">${escapeHTML(app.status)}</span></td>
                    <td>
                      ${
                        isApproved && linkedLease
                          ? `<button type="button" class="btn btn-sm btn-outline" data-view-lease="${escapeHTML(linkedLease.id)}">View Agreement</button>`
                          : `
                        <div style="display:flex; gap:0.4rem;">
                          <button type="button" class="btn btn-sm btn-primary" data-app-decision="Approved" data-app-id="${app.id}">Approve</button>
                          <button type="button" class="btn btn-sm btn-danger" data-app-decision="Declined" data-app-id="${app.id}">Decline</button>
                        </div>
                      `
                      }
                    </td>
                  </tr>
                `;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card" style="margin-bottom:1.5rem;">
          <div class="card-body" style="padding-bottom:0.5rem;">
            <h2 class="text-lg">Active Leases & Agreements</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Contract</th>
                  <th>Tenant</th>
                  <th>Property</th>
                  <th>Lease Period</th>
                  <th>Monthly Rent</th>
                  <th>Rent Payment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${
                  myLeases.length === 0
                    ? `
                  <tr>
                    <td colspan="8" style="text-align:center; padding:1.5rem; color:var(--text-muted);">
                      No active leases yet. Approve a tenant application above to generate an active lease agreement.
                    </td>
                  </tr>
                `
                    : myLeases
                        .map((lease) => {
                          const canDeactivate = (lease.status || 'Active') !== 'Terminated';
                          const linkedPay = findPaymentForLease(lease);

                          return `
                  <tr>
                    <td><strong>${escapeHTML(lease.contractNumber || lease.id.toUpperCase())}</strong></td>
                    <td>
                      <strong>${escapeHTML(lease.tenantName || 'Tenant')}</strong>
                      ${lease.tenantEmail ? `<div class="text-xs text-muted">${escapeHTML(lease.tenantEmail)}</div>` : ''}
                    </td>
                    <td>${escapeHTML(lease.propertyTitle)}</td>
                    <td>${escapeHTML(lease.startDate || '—')} → ${escapeHTML(lease.endDate || '—')} (${lease.termMonths || 12} mos)</td>
                    <td><strong>${formatPHP(lease.monthlyRent)}</strong></td>
                    <td>
                      ${
                        linkedPay?.status === 'Paid'
                          ? `<span class="badge badge-green">Paid • ${escapeHTML(linkedPay.method || 'Online')}</span>`
                          : `<span class="badge badge-amber">Due</span>`
                      }
                    </td>
                    <td>
                      ${renderLeaseStatusBadge(lease.status || 'Active')}
                      ${
                        lease.status === 'Move-Out Requested'
                          ? `<div class="text-xs text-muted" style="margin-top:0.2rem;">Tenant requested early move-out</div>`
                          : ''
                      }
                    </td>
                    <td>
                      <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                        <button type="button" class="btn btn-sm btn-primary" data-view-lease="${escapeHTML(lease.id)}">View Agreement</button>
                        ${
                          canDeactivate
                            ? `<button type="button" class="btn btn-sm btn-danger" data-deactivate-lease="${escapeHTML(lease.id)}">Deactivate</button>`
                            : ''
                        }
                      </div>
                    </td>
                  </tr>
                `;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card" style="margin-bottom:1.5rem;">
          <div class="card-body" style="padding-bottom:0.5rem;">
            <h2 class="text-lg">Rent Payments & Payment Methods</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>Property</th>
                  <th>Billing Period</th>
                  <th>Due Date</th>
                  <th>Amount</th>
                  <th>Payment Method</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${
                  myPayments.length === 0
                    ? `
                  <tr>
                    <td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);">
                      No rent invoices yet. Invoices appear automatically once a lease is approved.
                    </td>
                  </tr>
                `
                    : myPayments
                        .map((pay) => {
                          const isPaid = pay.status === 'Paid';
                          return `
                  <tr>
                    <td>
                      <strong>${escapeHTML(pay.tenantName || 'Tenant')}</strong>
                      ${pay.tenantEmail ? `<div class="text-xs text-muted">${escapeHTML(pay.tenantEmail)}</div>` : ''}
                    </td>
                    <td>${escapeHTML(pay.propertyTitle)}</td>
                    <td>${escapeHTML(pay.period || pay.description || 'Monthly Rent')}</td>
                    <td>${escapeHTML(pay.dueDate || '—')}</td>
                    <td><strong>${formatPHP(pay.amount)}</strong></td>
                    <td>
                      ${
                        isPaid && pay.method
                          ? `<span class="badge badge-green">${escapeHTML(pay.method)}</span>`
                          : `<span class="text-xs text-muted">—</span>`
                      }
                    </td>
                    <td>
                      <span class="badge ${getStatusBadgeClass(pay.status)}">${escapeHTML(pay.status)}</span>
                      ${isPaid && pay.paidAt ? `<div class="text-xs text-muted" style="margin-top:0.15rem;">Paid ${escapeHTML(pay.paidAt)}</div>` : ''}
                    </td>
                  </tr>
                `;
                        })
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
                  <th>Availability</th>
                  <th>Verification</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${
                  myProperties.length === 0
                    ? `
                  <tr>
                    <td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);">
                      You haven't listed any properties yet. Click <strong>+ Add New Property</strong> above to publish your first unit.
                    </td>
                  </tr>
                `
                    : myProperties
                        .map((p) => {
                          const isAvailable = checkPropertyAvailable(p);
                          return `
                  <tr>
                    <td><strong>${escapeHTML(p.title)}</strong></td>
                    <td>${escapeHTML(p.location)}</td>
                    <td>${escapeHTML(p.type)}</td>
                    <td><strong>${formatPHP(p.price)}</strong></td>
                    <td>
                      ${
                        isAvailable
                          ? `<span class="badge badge-green">Available</span>`
                          : `<span class="badge" style="background:#fee2e2; color:#991b1b;">Not Available</span>`
                      }
                    </td>
                    <td><span class="badge ${p.verified ? 'badge-green' : 'badge-amber'}">${p.verified ? 'Verified' : 'Pending'}</span></td>
                    <td><a href="./property.html?id=${encodeURIComponent(p.id)}" class="text-xs font-semibold text-green">View →</a></td>
                  </tr>
                `;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  `;

  container.querySelector('#open-add-listing-btn').addEventListener('click', () => {
    const currentProps = store.getState().properties || [];
    knownPropertyIdsBeforeAdd = new Set(currentProps.map((p) => p.id));
    pendingOwnerEmail = currentUser.email;
    openAddListingModal();
  });

  container.querySelectorAll('[data-app-decision]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const status = btn.dataset.appDecision;
      store.updateApplicationStatus(btn.dataset.appId, status);
      showToast(
        status === 'Approved'
          ? 'Application approved! Active lease agreement created and unit marked Not Available.'
          : `Application marked as ${status}.`
      );
    });
  });

  container.querySelectorAll('[data-view-lease]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetLease = myLeases.find((l) => l.id === btn.dataset.viewLease);
      if (targetLease) {
        const linkedPay = findPaymentForLease(targetLease);
        openLeaseAgreementModal(targetLease, linkedPay);
      }
    });
  });

  container.querySelectorAll('[data-deactivate-lease]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetLease = myLeases.find((l) => l.id === btn.dataset.deactivateLease);
      if (!targetLease) return;

      openDeactivateLeaseModal(targetLease, (reason) => {
        store.deactivateLease(targetLease.id, reason);
        showToast('Lease deactivated. The property is now Available again in Explore.');
      });
    });
  });
});