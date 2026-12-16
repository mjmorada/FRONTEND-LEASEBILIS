import { store } from '../state/store.js';
import { formatPHP, escapeHTML } from '../utils/formatters.js';
import { showToast } from './toast.js';

const getBackdrop = () => document.getElementById('modal-root');

function compressImageFile(file, maxWidth = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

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
        <p class="text-xs text-muted">${escapeHTML(payment.period || payment.description || 'Monthly Rent')} • ${escapeHTML(payment.propertyTitle)}</p>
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
          <option value="In Cash">In Cash (Direct Payment to Landlord)</option>
        </select>
      </div>

      <div
        id="cash-payment-note"
        style="display:none; padding:0.75rem 0.9rem; background:var(--green-50, #f0fdf4); border:1px solid var(--border-subtle); border-radius:var(--radius-md); font-size:0.8rem; color:var(--text-secondary); margin-bottom:1rem;"
      >
        <strong>In-Cash Settlement:</strong> Confirming this payment logs an <strong>In Cash</strong> receipt on both your account and the Landlord Portal.
      </div>

      <button type="submit" class="btn btn-primary btn-full">Confirm Payment</button>
    </form>
    `,
    (backdrop) => {
      const methodSelect = backdrop.querySelector('#pay-method');
      const cashNote = backdrop.querySelector('#cash-payment-note');

      methodSelect.addEventListener('change', () => {
        cashNote.style.display = methodSelect.value === 'In Cash' ? 'block' : 'none';
      });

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
  let uploadedImageDataUrl = '';

  openModal(
    `
    <div class="modal-header">
      <div>
        <h3 class="text-lg">List a New Property</h3>
        <p class="text-xs text-muted">Publish directly to the LeaseBilis Naga City catalog</p>
      </div>
      <button type="button" class="btn btn-sm btn-outline" data-close-modal>✕</button>
    </div>

    <form id="add-listing-form">
      <div class="form-group">
        <label class="form-label" for="listing-photo">Property Photo</label>
        <input
          id="listing-photo"
          name="photo"
          type="file"
          accept="image/*"
          class="form-control"
        />
        <div id="listing-photo-preview-wrap" style="display:none; margin-top:0.65rem; position:relative;">
          <img
            id="listing-photo-preview"
            alt="Property preview"
            style="width:100%; max-height:170px; object-fit:cover; border-radius:8px; border:1px solid var(--border-subtle);"
          />
          <button
            type="button"
            id="remove-listing-photo"
            class="btn btn-sm btn-secondary"
            style="position:absolute; top:0.45rem; right:0.45rem;"
          >
            Remove
          </button>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Property Title</label>
        <input name="title" class="form-control" placeholder="e.g., Magsaysay Avenue 1BR Apartment" required />
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Neighborhood / Address</label>
          <input name="location" class="form-control" placeholder="e.g., Brgy. Liboton, Naga City" required />
        </div>
        <div class="form-group">
          <label class="form-label">Property Type</label>
          <select name="type" class="form-control">
            <option value="Apartment">Apartment</option>
            <option value="Condo">Condo</option>
            <option value="Studio">Studio</option>
            <option value="Townhouse">Townhouse</option>
            <option value="Boardinghouse">Boardinghouse</option>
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
      const photoInput = backdrop.querySelector('#listing-photo');
      const previewWrap = backdrop.querySelector('#listing-photo-preview-wrap');
      const previewImg = backdrop.querySelector('#listing-photo-preview');
      const removePhotoBtn = backdrop.querySelector('#remove-listing-photo');

      photoInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
          uploadedImageDataUrl = await compressImageFile(file);
          previewImg.src = uploadedImageDataUrl;
          previewWrap.style.display = 'block';
        } catch (err) {
          console.error(err);
          showToast('Unable to load selected image.', 'error');
          photoInput.value = '';
          uploadedImageDataUrl = '';
          previewWrap.style.display = 'none';
        }
      });

      removePhotoBtn.addEventListener('click', () => {
        photoInput.value = '';
        uploadedImageDataUrl = '';
        previewImg.removeAttribute('src');
        previewWrap.style.display = 'none';
      });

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
          description: fd.get('description'),
          image: uploadedImageDataUrl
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