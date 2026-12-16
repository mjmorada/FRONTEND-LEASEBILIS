import { store } from '../state/store.js';
import { formatPHP, escapeHTML } from '../utils/formatters.js';
import { getPropertySVG } from '../utils/illustrations.js';
import { openApplicationModal } from '../components/modal.js';
import { mountPage } from './common.js';

const params = new URLSearchParams(window.location.search);
const requestedId = params.get('id');

mountPage('explore', (container) => {
  const { properties, favorites } = store.getState();
  const property = properties.find((p) => p.id === requestedId) || properties[0];

  if (!property) {
    container.innerHTML = `
      <section class="page-section">
        <div class="container card card-body" style="text-align:center; padding:3rem;">
          <h2>Property not found</h2>
          <p class="text-sm text-muted" style="margin:0.5rem 0 1.25rem;">This listing may have been removed or leased.</p>
          <a href="./explore.html" class="btn btn-primary">Back to Explore</a>
        </div>
      </section>
    `;
    return;
  }

  document.title = `${property.title} — LeaseBilis`;
  const isFav = favorites.includes(property.id);
  const moveInTotal = property.price * (property.advanceMonths + property.depositMonths);
  const photoSrc =
    property.image || (Array.isArray(property.images) ? property.images[0] : '');

  const isAvailable =
    typeof store?.isPropertyAvailable === 'function'
      ? store.isPropertyAvailable(property)
      : property.available !== false && property.status !== 'Leased';

  const existingApplication =
    typeof store?.getUserApplicationForProperty === 'function'
      ? store.getUserApplicationForProperty(property)
      : null;

  const appStatus = existingApplication?.status || '';
  const isApproved = appStatus === 'Approved' || appStatus === 'Accepted';
  const isDeclined = appStatus === 'Declined';
  const isPending = Boolean(existingApplication) && !isApproved && !isDeclined;

  let topStatusBadge = '';
  if (isApproved) {
    topStatusBadge = '<span class="badge badge-green">✓ Application Approved</span>';
  } else if (isDeclined) {
    topStatusBadge =
      '<span class="badge" style="background:#fee2e2; color:#991b1b; font-weight:600;">✕ Application Declined</span>';
  } else if (isPending) {
    topStatusBadge = '<span class="badge badge-amber">⏳ Application Pending</span>';
  } else if (!isAvailable) {
    topStatusBadge =
      '<span class="badge" style="background:#fee2e2; color:#991b1b; font-weight:600;">Not Available</span>';
  }

  let sidebarStatusBanner = '';
  if (isApproved) {
    sidebarStatusBanner = `
      <div style="padding:0.75rem 0.9rem; background:var(--green-50, #f0fdf4); border:1px solid var(--green-700, #15803d); border-radius:var(--radius-md); color:var(--green-800, #166534); font-size:0.82rem; margin-bottom:1rem;">
        <strong>Application Approved:</strong> The landlord accepted your application${existingApplication.submittedAt ? ` (submitted ${escapeHTML(existingApplication.submittedAt)})` : ''}. Your lease agreement is now active.
      </div>
    `;
  } else if (isDeclined) {
    sidebarStatusBanner = `
      <div style="padding:0.75rem 0.9rem; background:#fef2f2; border:1px solid #fecaca; border-radius:var(--radius-md); color:#991b1b; font-size:0.82rem; margin-bottom:1rem;">
        <strong>Application Declined:</strong> The landlord declined your lease application for this unit.
      </div>
    `;
  } else if (isPending) {
    sidebarStatusBanner = `
      <div style="padding:0.75rem 0.9rem; background:#fffbeb; border:1px solid #fde68a; border-radius:var(--radius-md); color:#92400e; font-size:0.82rem; margin-bottom:1rem;">
        <strong>Application Pending Review:</strong> Submitted on ${escapeHTML(existingApplication.submittedAt || 'Today')}. Waiting for the landlord to accept or decline.
      </div>
    `;
  } else if (!isAvailable) {
    sidebarStatusBanner = `
      <div style="padding:0.75rem 0.9rem; background:#fef2f2; border:1px solid #fecaca; border-radius:var(--radius-md); color:#991b1b; font-size:0.82rem; margin-bottom:1rem;">
        <strong>Not Available:</strong> This unit currently has an active lease agreement and is not accepting new applications.
      </div>
    `;
  }

  let primaryActionHTML = '';
  if (isApproved) {
    primaryActionHTML = `<a href="./leases.html" class="btn btn-primary btn-full">✓ Approved — View Active Lease →</a>`;
  } else if (isDeclined) {
    primaryActionHTML = `<button type="button" class="btn btn-outline btn-full" disabled style="color:#991b1b; border-color:#fecaca; background:#fef2f2; cursor:not-allowed; font-weight:600; opacity:0.9;">✕ Application Declined</button>`;
  } else if (isPending) {
    primaryActionHTML = `<button type="button" class="btn btn-outline btn-full" disabled style="color:#92400e; border-color:#fde68a; background:#fffbeb; cursor:not-allowed; font-weight:600; opacity:0.9;">⏳ Pending Landlord Decision</button>`;
  } else if (!isAvailable) {
    primaryActionHTML = `<button type="button" class="btn btn-outline btn-full" disabled style="color:#991b1b; border-color:#fecaca; background:#fef2f2; cursor:not-allowed; opacity:0.85;">Not Available (Leased)</button>`;
  } else {
    primaryActionHTML = `<button id="apply-lease-btn" type="button" class="btn btn-primary btn-full">Apply for Lease</button>`;
  }

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div style="margin-bottom:1rem;">
          <a href="./explore.html" class="text-sm font-semibold text-green">← Back to Explore</a>
        </div>

        <div class="detail-layout">
          <div style="display:flex; flex-direction:column; gap:1.25rem;">
            <div class="card">
              <div style="height:310px; background:var(--green-50); overflow:hidden; ${isAvailable || isApproved ? '' : 'opacity:0.85;'}">
                ${
                  photoSrc
                    ? `<img src="${escapeHTML(photoSrc)}" alt="${escapeHTML(property.title)}" style="width:100%; height:100%; object-fit:cover; display:block;" />`
                    : getPropertySVG(property.variant)
                }
              </div>
              <div class="card-body">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:0.75rem; align-items:flex-start;">
                  <div>
                    <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.5rem;">
                      ${topStatusBadge}
                      ${property.verified ? '<span class="badge badge-green">✓ Verified Listing</span>' : ''}
                      <span class="badge badge-neutral">${escapeHTML(property.type)}</span>
                      <span class="badge badge-neutral">${escapeHTML(property.furnished)}</span>
                    </div>
                    <h1 class="text-2xl">${escapeHTML(property.title)}</h1>
                    <p class="text-sm text-muted">${escapeHTML(property.location)}</p>
                  </div>

                  <button type="button" class="btn btn-outline btn-sm" data-action="toggle-favorite" data-id="${property.id}">
                    ${isFav ? '♥ Saved' : '♡ Save Unit'}
                  </button>
                </div>

                <div class="grid-4" style="margin:1.25rem 0; padding:1rem; background:var(--bg-page); border-radius:var(--radius-md);">
                  <div><span class="text-xs text-muted">Bedrooms</span><div class="font-bold">${property.bedrooms === 0 ? 'Studio' : property.bedrooms}</div></div>
                  <div><span class="text-xs text-muted">Bathrooms</span><div class="font-bold">${property.bathrooms}</div></div>
                  <div><span class="text-xs text-muted">Floor Area</span><div class="font-bold">${property.areaSqm} sqm</div></div>
                  <div><span class="text-xs text-muted">Min. Lease</span><div class="font-bold">${property.minTermMonths} Months</div></div>
                </div>

                <h3 class="text-base" style="margin-bottom:0.4rem;">About this Unit</h3>
                <p class="text-sm text-secondary" style="margin-bottom:1.25rem;">${escapeHTML(property.description)}</p>

                <h3 class="text-base" style="margin-bottom:0.65rem;">Amenities & Features</h3>
                <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                  ${property.amenities
                    .map((a) => `<span class="badge badge-green">${escapeHTML(a)}</span>`)
                    .join('')}
                </div>
              </div>
            </div>
          </div>

          <aside style="display:flex; flex-direction:column; gap:1rem;">
            <div class="card card-body">
              <div style="display:flex; align-items:baseline; gap:0.35rem; margin-bottom:1rem;">
                <span class="text-2xl font-bold ${isAvailable || isApproved ? 'text-green' : 'text-muted'}">${formatPHP(property.price)}</span>
                <span class="text-sm text-muted">/ month</span>
              </div>

              ${sidebarStatusBanner}

              <div style="display:flex; flex-direction:column; gap:0.5rem; font-size:0.875rem; padding:0.9rem; background:var(--bg-page); border-radius:var(--radius-md); margin-bottom:1.15rem;">
                <div style="display:flex; justify-content:space-between;">
                  <span class="text-secondary">${property.advanceMonths} Month Advance</span>
                  <strong>${formatPHP(property.price * property.advanceMonths)}</strong>
                </div>
                <div style="display:flex; justify-content:space-between;">
                  <span class="text-secondary">${property.depositMonths} Months Security Deposit</span>
                  <strong>${formatPHP(property.price * property.depositMonths)}</strong>
                </div>
                <div style="display:flex; justify-content:space-between; padding-top:0.5rem; border-top:1px solid var(--border-subtle);">
                  <span class="font-semibold">Total Move-In Estimate</span>
                  <strong class="text-green">${formatPHP(moveInTotal)}</strong>
                </div>
              </div>

              <div style="display:flex; flex-direction:column; gap:0.6rem;">
                ${primaryActionHTML}
                <button id="message-landlord-btn" type="button" class="btn btn-secondary btn-full">Message Landlord</button>
              </div>
            </div>

            <div class="card card-body">
              <span class="text-xs text-muted">Property Owner / Landlord</span>
              <h3 class="text-base" style="margin-top:0.2rem;">${escapeHTML(property.landlordName)}</h3>
              <p class="text-xs text-green" style="margin-top:0.2rem;">${escapeHTML(property.landlordResponse)}</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;

  const applyBtn = container.querySelector('#apply-lease-btn');
  if (applyBtn && isAvailable && !existingApplication) {
    applyBtn.addEventListener('click', () => {
      openApplicationModal(property);
    });
  }

  container.querySelector('#message-landlord-btn').addEventListener('click', () => {
    const threadId = store.startOrOpenThread(property);
    window.location.href = `./messages.html?thread=${encodeURIComponent(threadId)}`;
  });
});