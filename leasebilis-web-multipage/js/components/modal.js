import { store } from '../state/store.js';
import { formatPHP, escapeHTML } from '../utils/formatters.js';
import { showToast } from './toast.js';

const getBackdrop = () => document.getElementById('modal-root');

export function closeModal() {
  const backdrop = getBackdrop();
  if (!backdrop) return;
  backdrop.classList.add('hidden');
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.innerHTML = '';
}

function openModal(html, onMount) {
  const backdrop = getBackdrop();
  if (!backdrop) return;

  backdrop.innerHTML = `<div class="modal-dialog" role="dialog" aria-modal="true">${html}</div>`;
  backdrop.classList.remove('hidden');
  backdrop.setAttribute('aria-hidden', 'false');

  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeModal();
  };

  const closeBtn = backdrop.querySelector('[data-close-modal]');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  if (typeof onMount === 'function') onMount(backdrop);
}

export function openApplicationModal(property) {
  const moveInTotal = property.price * (property.depositMonths + property.advanceMonths);

  openModal(
    `
    <div class="modal-header">
      <div>
        <h3 class="text-lg">Apply for Lease</h3>
        <p class="text-xs text-muted">${escapeHTML(property.title)}</p>
      </div>
      <button type="button" class="btn btn-sm btn-outline" data-close-modal>✕</button>
    </div>

    <form id="lease-app-form">
      <div class="form-group">
        <label class="form-label" for="app-move-in">Target Move-In Date</label>
        <input id="app-move-in" name="moveInDate" type="date" class="form-control" value="2026-12-15" required />
      </div>

      <div class="form-group">
        <label class="form-label" for="app-term">Lease Term (Months)</label>
        <select id="app-term" name="termMonths" class="form-control">
          <option value="6" ${property.minTermMonths === 6 ? 'selected' : ''}>6 Months</option>
          <option value="12" ${property.minTermMonths === 12 ? 'selected' : ''}>12 Months (Standard)</option>
          <option value="24">24 Months</option>
        </select>
      </div>

      <div class="form-group">
        <label class="form-label" for="app-notes">Note to Landlord (Optional)</label>
        <textarea id="app-notes" name="notes" rows="3" class="form-control" placeholder="Introduce yourself, occupation, or preferred viewing time..."></textarea>
      </div>

      <div class="card" style="background:var(--green-50); padding:0.9rem; margin-bottom:1rem;">
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:0.25rem;">
          <span>Monthly Rent</span>
          <strong>${formatPHP(property.price)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem;">
          <span>Est. Move-In (${property.advanceMonths} Adv + ${property.depositMonths} Dep)</span>
          <strong class="text-green">${formatPHP(moveInTotal)}</strong>
        </div>
      </div>

      <button type="submit" class="btn btn-primary btn-full">Submit Lease Application</button>
    </form>
    `,
    (backdrop) => {
      const form = backdrop.querySelector('#lease-app-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        store.submitApplication({
          propertyId: property.id,
          moveInDate: fd.get('moveInDate'),
          termMonths: fd.get('termMonths'),
          notes: fd.get('notes')
        });
        closeModal();
        showToast('Lease application submitted! Track it in My Leases.');
      });
    }
  );
}

export function openPaymentModal(payment) {
  openModal(
    `
    <div class="modal-header">
      <div>
        <h3 class="text-lg">Pay Rent Bill</h3>
        <p class="text-xs text-muted">${escapeHTML(payment.period)} • ${escapeHTML(payment.propertyTitle)}</p>
      </div>
      <button type="button" class="btn btn-sm btn-outline" data-close-modal>✕</button>
    </div>

    <form id="rent-payment-form">
      <div class="card" style="background:var(--green-50); padding:1rem; margin-bottom:1rem; text-align:center;">
        <span class="text-xs text-muted">Amount Due</span>
        <div class="text-2xl font-bold text-green">${formatPHP(payment.amount)}</div>
      </div>

      <div class="form-group">
        <label class="form-label" for="pay-method">Payment Method</label>
        <select id="pay-method" name="method" class="form-control">
          <option value="GCash">GCash Instant Transfer</option>
          <option value="Maya">Maya Wallet</option>
          <option value="BPI Online">BPI Online Banking</option>
          <option value="Credit / Debit Card">Credit / Debit Card</option>
        </select>
      </div>

      <button type="submit" class="btn btn-primary btn-full">Confirm Payment</button>
    </form>
    `,
    (backdrop) => {
      backdrop.querySelector('#rent-payment-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const method = new FormData(e.target).get('method');
        store.payBill(payment.id, method);
        closeModal();
        showToast(`Payment of ${formatPHP(payment.amount)} confirmed via ${method}.`);
      });
    }
  );
}

export function openAddListingModal() {
  openModal(
    `
    <div class="modal-header">
      <div>
        <h3 class="text-lg">List a New Property</h3>
        <p class="text-xs text-muted">Publish directly to the LeaseBilis catalog</p>
      </div>
      <button type="button" class="btn btn-sm btn-outline" data-close-modal>✕</button>
    </div>

    <form id="add-listing-form">
      <div class="form-group">
        <label class="form-label">Property Title</label>
        <input name="title" class="form-control" placeholder="e.g., Naga City" required />
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Neighborhood / Address</label>
          <input name="location" class="form-control" placeholder="e.g., Naga City" required />
        </div>
        <div class="form-group">
          <label class="form-label">Property Type</label>
          <select name="type" class="form-control">
            <option value="Condo">Condo</option>
            <option value="Studio">Studio</option>
            <option value="Apartment">Apartment</option>
            <option value="Townhouse">Townhouse</option>
            <option value="Townhouse">Boardinghouse</option>
          </select>
        </div>
      </div>

      <div class="grid-3">
        <div class="form-group">
          <label class="form-label">Monthly Rent (₱)</label>
          <input name="price" type="number" min="1000" step="500" class="form-control" value="8500" required />
        </div>
        <div class="form-group">
          <label class="form-label">Bedrooms</label>
          <input name="bedrooms" type="number" min="0" max="6" class="form-control" value="1" required />
        </div>
        <div class="form-group">
          <label class="form-label">Floor Area (sqm)</label>
          <input name="areaSqm" type="number" min="15" class="form-control" value="36" required />
        </div>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Bathrooms</label>
          <input name="bathrooms" type="number" min="1" max="5" class="form-control" value="1" required />
        </div>
        <div class="form-group">
          <label class="form-label">Furnishing</label>
          <select name="furnished" class="form-control">
            <option value="Fully Furnished">Fully Furnished</option>
            <option value="Semi-Furnished">Semi-Furnished</option>
            <option value="Bare">Bare</option>
          </select>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Description</label>
        <textarea name="description" rows="3" class="form-control" required placeholder="Highlight nearby transit, natural lighting, and unit inclusions..."></textarea>
      </div>

      <label style="display:flex; align-items:center; gap:0.5rem; margin-bottom:1rem; font-size:0.85rem;">
        <input type="checkbox" name="petFriendly" checked /> Pet-Friendly Property
      </label>

      <button type="submit" class="btn btn-primary btn-full">Publish Listing</button>
    </form>
    `,
    (backdrop) => {
      backdrop.querySelector('#add-listing-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        store.addListing({
          title: fd.get('title'),
          location: fd.get('location'),
          type: fd.get('type'),
          price: fd.get('price'),
          bedrooms: fd.get('bedrooms'),
          bathrooms: fd.get('bathrooms'),
          areaSqm: fd.get('areaSqm'),
          furnished: fd.get('furnished'),
          petFriendly: fd.get('petFriendly') === 'on',
          description: fd.get('description')
        });
        closeModal();
        showToast('New property published to Explore & Map View!');
      });
    }
  );
}

export function openContractModal(lease) {
  openModal(`
    <div class="modal-header">
      <div>
        <h3 class="text-lg">Digital Lease Contract</h3>
        <p class="text-xs text-muted">Contract ID: ${escapeHTML(lease.id)}</p>
      </div>
      <button type="button" class="btn btn-sm btn-outline" data-close-modal>✕</button>
    </div>

    <div style="display:flex; flex-direction:column; gap:0.75rem; font-size:0.875rem;">
      <div class="card" style="padding:0.9rem; background:var(--bg-page);">
        <strong>Property:</strong> ${escapeHTML(lease.propertyTitle)}<br/>
        <strong>Landlord:</strong> ${escapeHTML(lease.landlordName)}<br/>
        <strong>Term:</strong> ${lease.startDate} to ${lease.endDate}<br/>
        <strong>Monthly Rent:</strong> ${formatPHP(lease.monthlyRent)} (Due every 1st of the month)
      </div>
      <p class="text-secondary">
        This Residential Lease Agreement is digitally verified under LeaseBilis standard terms. Security deposits are held in accordance with the signed move-in inspection checklist.
      </p>
      <button type="button" class="btn btn-primary" data-close-modal>Close Preview</button>
    </div>
  `);
}
