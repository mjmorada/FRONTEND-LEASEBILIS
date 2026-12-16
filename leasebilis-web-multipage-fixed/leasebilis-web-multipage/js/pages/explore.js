import { store } from '../state/store.js';
import { formatPHP, escapeHTML } from '../utils/formatters.js';
import { renderPropertyCard } from '../components/propertyCard.js';
import { mountPage } from './common.js';

const params = new URLSearchParams(window.location.search);
if (params.has('search') || params.has('type') || params.has('maxPrice')) {
  store.setFilter({
    search: params.get('search') || '',
    type: params.get('type') || 'All',
    maxPrice: Number(params.get('maxPrice') || 50000)
  });
}

mountPage('explore', (container) => {
  const activeElementId = document.activeElement?.id;
  const cursorPos =
    activeElementId === 'filter-search' ? document.activeElement.selectionStart : null;

  const { filters, favorites } = store.getState();
  const listings = store.getFilteredProperties();

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <div>
            <h1 class="text-2xl">Explore Rental Properties</h1>
            <p class="text-sm text-muted">Showing <strong>${listings.length}</strong> available properties in Naga City</p>
          </div>
          <div style="display:flex; gap:0.6rem; align-items:center;">
            <select id="sort-select" class="form-control" style="width:auto;">
              <option value="recommended" ${filters.sortBy === 'recommended' ? 'selected' : ''}>Sort: Recommended</option>
              <option value="price-asc" ${filters.sortBy === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
              <option value="price-desc" ${filters.sortBy === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
              <option value="rating" ${filters.sortBy === 'rating' ? 'selected' : ''}>Highest Rated</option>
            </select>
            <a href="./map.html" class="btn btn-secondary">Open Map View</a>
          </div>
        </div>

        <div class="explore-layout">
          <aside class="card card-body filter-panel">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
              <h3 class="text-base">Filters</h3>
              <button id="reset-filters-btn" class="text-xs font-semibold text-green" type="button">Reset</button>
            </div>

            <div class="form-group">
              <label class="form-label" for="filter-search">Keyword / Location</label>
              <input id="filter-search" class="form-control" type="text" value="${escapeHTML(filters.search)}" placeholder="Francia, Liboton, Magsaysay..." />
            </div>

            <div class="form-group">
              <label class="form-label" for="filter-type">Property Type</label>
              <select id="filter-type" class="form-control">
                ${['All', 'Apartment', 'Condo', 'Studio', 'Townhouse', 'Boardinghouse']
                  .map((t) => `<option value="${t}" ${filters.type === t ? 'selected' : ''}>${t}</option>`)
                  .join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="filter-price">
                Max Monthly Rent: <strong class="text-green">${formatPHP(filters.maxPrice)}</strong>
              </label>
              <input id="filter-price" type="range" min="1000" max="50000" step="1000" value="${filters.maxPrice}" />
            </div>

            <label style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.65rem; font-size:0.85rem;">
              <input id="filter-verified" type="checkbox" ${filters.verifiedOnly ? 'checked' : ''} />
              Verified Landlords Only
            </label>

            <label style="display:flex; align-items:center; gap:0.5rem; font-size:0.85rem;">
              <input id="filter-pet" type="checkbox" ${filters.petFriendlyOnly ? 'checked' : ''} />
              Pet-Friendly Units
            </label>
          </aside>

          <div>
            ${
              listings.length > 0
                ? `<div class="grid-2">${listings
                    .map((p) => renderPropertyCard(p, favorites.includes(p.id)))
                    .join('')}</div>`
                : `<div class="card card-body" style="text-align:center; padding:3rem 1.5rem;">
                    <h3 class="text-lg" style="margin-bottom:0.4rem;">No matching units found</h3>
                    <p class="text-sm text-muted" style="margin-bottom:1rem;">Try widening your budget or clearing active filters.</p>
                    <button id="empty-reset-btn" class="btn btn-primary" type="button">Reset Filters</button>
                  </div>`
            }
          </div>
        </div>
      </div>
    </section>
  `;

  const searchInput = container.querySelector('#filter-search');
  if (activeElementId === 'filter-search' && searchInput) {
    searchInput.focus();
    if (cursorPos !== null) {
      searchInput.setSelectionRange(cursorPos, cursorPos);
    }
  }

  searchInput.addEventListener('input', (e) => {
    store.setFilter({ search: e.target.value });
  });
  container.querySelector('#filter-type').addEventListener('change', (e) => {
    store.setFilter({ type: e.target.value });
  });
  container.querySelector('#filter-price').addEventListener('change', (e) => {
    store.setFilter({ maxPrice: Number(e.target.value) });
  });
  container.querySelector('#filter-verified').addEventListener('change', (e) => {
    store.setFilter({ verifiedOnly: e.target.checked });
  });
  container.querySelector('#filter-pet').addEventListener('change', (e) => {
    store.setFilter({ petFriendlyOnly: e.target.checked });
  });
  container.querySelector('#sort-select').addEventListener('change', (e) => {
    store.setFilter({ sortBy: e.target.value });
  });

  const resetBtn = container.querySelector('#reset-filters-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => store.resetFilters());
  const emptyReset = container.querySelector('#empty-reset-btn');
  if (emptyReset) emptyReset.addEventListener('click', () => store.resetFilters());
});
