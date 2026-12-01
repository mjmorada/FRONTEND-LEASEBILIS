import { store } from '../state/store.js';
import { formatPHP, formatShortPHP, escapeHTML } from '../utils/formatters.js';
import { mountPage } from './common.js';

mountPage('map', (container) => {
  const { selectedMapPropertyId } = store.getState();
  const listings = store.getFilteredProperties();
  const selected =
    listings.find((p) => p.id === selectedMapPropertyId) || listings[0] || null;

  container.innerHTML = `
    <section class="map-split-layout">
      <div class="map-sidebar">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h2 class="text-lg">Map Explorer</h2>
          <span class="badge badge-green">${listings.length} units</span>
        </div>

        ${listings
          .map(
            (p) => `
          <div
            class="card card-body"
            data-map-select="${p.id}"
            style="cursor:pointer; padding:0.9rem; border-color:${
              selected && selected.id === p.id ? 'var(--green-800)' : 'var(--border-subtle)'
            }; background:${selected && selected.id === p.id ? 'var(--green-50)' : '#fff'};"
          >
            <div style="display:flex; justify-content:space-between; gap:0.5rem;">
              <strong class="text-sm">${escapeHTML(p.title)}</strong>
              <strong class="text-sm text-green">${formatShortPHP(p.price)}</strong>
            </div>
            <p class="text-xs text-muted" style="margin:0.2rem 0 0.45rem;">${escapeHTML(p.location)}</p>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="text-xs text-secondary">${p.type} • ${p.areaSqm} sqm</span>
              <a href="./property.html?id=${encodeURIComponent(p.id)}" class="text-xs font-semibold text-green">Details →</a>
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="map-canvas">
        <div style="position:absolute; top:1rem; left:1rem; background:rgba(255,255,255,0.92); padding:0.5rem 0.85rem; border-radius:var(--radius-md); font-size:0.8rem; font-weight:600; box-shadow:var(--shadow-xs);">
          Naga City Interactive Leasing Map
        </div>

        ${listings
          .map(
            (p) => `
          <button
            type="button"
            class="map-pin ${selected && selected.id === p.id ? 'active' : ''}"
            style="left:${p.coords.x}%; top:${p.coords.y}%;"
            data-map-select="${p.id}"
          >
            ${formatShortPHP(p.price)}
          </button>
        `
          )
          .join('')}

        ${
          selected
            ? `
          <div class="card card-body map-floating-card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
              <div>
                <span class="badge badge-green" style="margin-bottom:0.35rem;">${escapeHTML(selected.type)}</span>
                <h3 class="text-base">${escapeHTML(selected.title)}</h3>
                <p class="text-xs text-muted">${escapeHTML(selected.location)}</p>
              </div>
              <strong class="text-base text-green">${formatPHP(selected.price)}</strong>
            </div>
            <p class="text-xs text-secondary" style="margin:0.65rem 0 0.9rem;">
              ${selected.bedrooms === 0 ? 'Studio' : `${selected.bedrooms} BR`} • ${selected.bathrooms} Bath • ${selected.areaSqm} sqm • ${escapeHTML(selected.furnished)}
            </p>
            <a href="./property.html?id=${encodeURIComponent(selected.id)}" class="btn btn-primary btn-sm btn-full">Inspect Unit & Apply</a>
          </div>
        `
            : ''
        }
      </div>
    </section>
  `;

  container.querySelectorAll('[data-map-select]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      store.setSelectedMapProperty(el.dataset.mapSelect);
    });
  });
});
