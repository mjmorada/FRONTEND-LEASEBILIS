import { store } from '../state/store.js';
import { formatPHP, formatShortPHP, escapeHTML } from '../utils/formatters.js';
import { mountPage } from './common.js';

let leafletMap = null;

function renderOpenStreetMap(listings, selected) {
  const mapEl = document.getElementById('osm-map');
  if (!mapEl || typeof L === 'undefined') return;

  // Destroy previous map instance safely when store re-renders the page
  if (leafletMap) {
    leafletMap.remove();
    leafletMap = null;
  }

  const centerLat = selected?.coords?.lat ?? 13.6240;
  const centerLng = selected?.coords?.lng ?? 123.1850;
  const zoomLevel = selected ? 15 : 14;

  leafletMap = L.map('osm-map', {
    zoomControl: true
  }).setView([centerLat, centerLng], zoomLevel);

  // Free OpenStreetMap tiles + required attribution
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(leafletMap);

  listings.forEach((p) => {
    const lat = p.coords?.lat ?? 13.6240;
    const lng = p.coords?.lng ?? 123.1850;
    const isSelected = selected && selected.id === p.id;

    const marker = L.marker([lat, lng]).addTo(leafletMap);

    marker.bindPopup(`
      <div style="min-width: 170px;">
        <strong>${escapeHTML(p.title)}</strong><br />
        <span style="font-size: 12px; color: #555;">${escapeHTML(p.location)}</span><br />
        <strong style="color: #166534;">${formatPHP(p.price)}/mo</strong><br />
        <a href="./property.html?id=${encodeURIComponent(p.id)}" style="font-size: 12px; font-weight: 600; color: #166534;">
          View Details &rarr;
        </a>
      </div>
    `);

    marker.on('click', () => {
      if (!isSelected) {
        store.setSelectedMapProperty(p.id);
      }
    });

    if (isSelected) {
      marker.openPopup();
    }
  });

  // Ensure tiles fill the container cleanly inside flex/grid layouts
  setTimeout(() => {
    if (leafletMap) leafletMap.invalidateSize();
  }, 100);
}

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

      <div class="map-canvas" style="position:relative; min-height:540px;">
        <div
          id="osm-map"
          style="position:absolute; inset:0; width:100%; height:100%; min-height:540px; z-index:1;"
        ></div>

        <div style="position:absolute; top:1rem; right:1rem; z-index:500; background:rgba(255,255,255,0.94); padding:0.5rem 0.85rem; border-radius:var(--radius-md); font-size:0.8rem; font-weight:600; box-shadow:var(--shadow-xs);">
          Naga City Interactive Leasing Map
        </div>

        ${
          selected
            ? `
          <div class="card card-body map-floating-card" style="z-index:500;">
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

  renderOpenStreetMap(listings, selected);
});