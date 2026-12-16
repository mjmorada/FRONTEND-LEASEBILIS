import { store } from '../state/store.js';
import { formatPHP, escapeHTML } from '../utils/formatters.js';
import { getPropertySVG } from '../utils/illustrations.js';

export function renderPropertyCard(property, isFavorite = false) {
  const photoSrc =
    property.image || (Array.isArray(property.images) ? property.images[0] : '');

  const isAvailable =
    typeof store?.isPropertyAvailable === 'function'
      ? store.isPropertyAvailable(property)
      : property.available !== false && property.status !== 'Leased';

  return `
    <article class="card property-card" data-property-id="${property.id}">
      <div class="property-thumb" style="${isAvailable ? '' : 'opacity:0.82;'}">
        ${
          photoSrc
            ? `<img src="${escapeHTML(photoSrc)}" alt="${escapeHTML(property.title)}" style="width:100%; height:100%; object-fit:cover; display:block;" />`
            : getPropertySVG(property.variant)
        }
        <div class="property-thumb-badges">
          ${
            !isAvailable
              ? '<span class="badge" style="background:#fee2e2; color:#991b1b; font-weight:600;">Not Available</span>'
              : ''
          }
          ${property.verified ? '<span class="badge badge-green">✓ Verified</span>' : ''}
          <span class="badge badge-neutral">${escapeHTML(property.type)}</span>
        </div>
        <button
          type="button"
          class="fav-btn ${isFavorite ? 'active' : ''}"
          data-action="toggle-favorite"
          data-id="${property.id}"
          aria-label="Toggle favorite"
        >
          ${isFavorite ? '♥' : '♡'}
        </button>
      </div>

      <div class="card-body" style="display:flex; flex-direction:column; flex:1;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
          <h3 class="text-base" style="margin-bottom:0.2rem;">
            <a href="./property.html?id=${encodeURIComponent(property.id)}">${escapeHTML(property.title)}</a>
          </h3>
          <span class="text-xs font-semibold text-green">★ ${Number(property.rating || 5.0).toFixed(1)}</span>
        </div>

        <p class="text-sm text-muted">${escapeHTML(property.location)}</p>

        <div class="property-meta-row">
          <span>${property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} BR`}</span>
          <span>•</span>
          <span>${property.bathrooms} Bath</span>
          <span>•</span>
          <span>${property.areaSqm} sqm</span>
        </div>

        <div class="property-card-footer">
          <div>
            <span class="text-lg font-bold ${isAvailable ? 'text-green' : 'text-muted'}">${formatPHP(property.price)}</span>
            <span class="text-xs text-muted">/mo</span>
          </div>
          ${
            isAvailable
              ? `<a href="./property.html?id=${encodeURIComponent(property.id)}" class="btn btn-sm btn-primary">View Unit</a>`
              : `<a href="./property.html?id=${encodeURIComponent(property.id)}" class="btn btn-sm btn-outline" style="color:#991b1b; border-color:#fecaca; background:#fef2f2;">Not Available</a>`
          }
        </div>
      </div>
    </article>
  `;
}
