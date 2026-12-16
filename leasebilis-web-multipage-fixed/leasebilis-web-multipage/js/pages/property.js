import { store } from '../state/store.js';
import { formatPHP, escapeHTML } from '../utils/formatters.js';
import { getPropertySVG } from '../utils/illustrations.js';
import { openApplicationModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { mountPage } from './common.js';

const params = new URLSearchParams(window.location.search);
const requestedId = params.get('id');

mountPage('explore', (container) => {
  const { properties, favorites, currentUser } = store.getState();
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

  const isAuthenticated = Boolean(currentUser?.isAuthenticated);
  const role = currentUser?.role || 'tenant';
  const userEmail = (currentUser?.email || '').trim().toLowerCase();
  const isOwner =
    isAuthenticated &&
    property.landlordEmail &&
    property.landlordEmail.trim().toLowerCase() === userEmail;

  let actionButtonsHTML = '';
  if (!isAuthenticated) {
    actionButtonsHTML = `
      <a href="./login.html" class="btn btn-primary btn-full">Sign In to Apply</a>
      <a href="./register.html" class="btn btn-secondary btn-full">Create Tenant Account</a>
    `;
  } else if (role === 'admin') {
    actionButtonsHTML = `
      <a href="./admin.html" class="btn btn-primary btn-full">Manage in Admin Portal</a>
    `;
  } else if (isOwner || role === 'landlord') {
    actionButtonsHTML = `
      <a href="./landlord.html" class="btn btn-primary btn-full">Manage in Landlord Portal</a>
      ${
        !isOwner
          ? `<button id="message-landlord-btn" type="button" class="btn btn-secondary btn-full">Message Property Owner</button>`
          : ''
      }
    `;
  } else {
    actionButtonsHTML = `
      <button id="apply-lease-btn" type="button" class="btn btn-primary btn-full">Apply for Lease</button>
      <button id="message-landlord-btn" type="button" class="btn btn-secondary btn-full">Message Landlord</button>
    `;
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
              <div style="height:310px; background:var(--green-50); overflow:hidden;">
                ${
                  photoSrc
                    ? `<img src="${escapeHTML(photoSrc)}" alt="${escapeHTML(property.title)}" style="width:100%; height:100%; object-fit:cover; display:block;" />`
                    : getPropertySVG(property.variant)
                }
              </div>
              <div class="card-body">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:0.75rem; align-items:flex-start;">
                  <div>
                    <div style="display:flex; gap:0.45rem; margin-bottom:0.5rem;">
                      ${property.verified ? '<span class="badge badge-green">✓ Verified Listing</span>' : '<span class="badge badge-amber">Pending Verification</span>'}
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
                  ${(property.amenities || [])
                    .map((a) => `<span class="badge badge-green">${escapeHTML(a)}</span>`)
                    .join('')}
                </div>
              </div>
            </div>
          </div>

          <aside style="display:flex; flex-direction:column; gap:1rem;">
            <div class="card card-body">
              <div style="display:flex; align-items:baseline; gap:0.35rem; margin-bottom:1rem;">
                <span class="text-2xl font-bold text-green">${formatPHP(property.price)}</span>
                <span class="text-sm text-muted">/ month</span>
              </div>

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
                ${actionButtonsHTML}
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
  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      if (!currentUser?.isAuthenticated) {
        showToast('Please sign in as a Tenant to apply.', 'error');
        window.location.href = './login.html';
        return;
      }
      openApplicationModal(property);
    });
  }

  const msgBtn = container.querySelector('#message-landlord-btn');
  if (msgBtn) {
    msgBtn.addEventListener('click', () => {
      if (!currentUser?.isAuthenticated) {
        showToast('Please sign in to message the landlord.', 'error');
        window.location.href = './login.html';
        return;
      }
      const threadId = store.startOrOpenThread(property);
      window.location.href = `./messages.html?thread=${encodeURIComponent(threadId)}`;
    });
  }
});
