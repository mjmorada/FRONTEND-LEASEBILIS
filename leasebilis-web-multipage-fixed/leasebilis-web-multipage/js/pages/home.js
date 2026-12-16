import { store } from '../state/store.js';
import { renderPropertyCard } from '../components/propertyCard.js';
import { mountPage } from './common.js';

mountPage('home', (container) => {
  const { properties, favorites } = store.getState();
  const featured = properties.slice(0, 3);

  container.innerHTML = `
    <section class="hero-banner">
      <div class="container hero-grid">
        <div>
          <span class="badge badge-green">Verified Residential Leasing</span>
          <h1 class="hero-title">Find, verify, and lease your next home faster.</h1>
          <p class="hero-subtitle">
            Browse verified Naga City condos, apartments, and boarding houses with transparent move-in costs, digital contracts, and instant rent tracking.
          </p>

          <form id="hero-search-form" class="hero-search-bar">
            <input type="text" name="search" class="form-control" placeholder="Search Francia, Liboton, Magsaysay..." />
            <select name="type" class="form-control">
              <option value="All">All Types</option>
              <option value="Apartment">Apartment</option>
              <option value="Condo">Condo</option>
              <option value="Studio">Studio</option>
              <option value="Townhouse">Townhouse</option>
              <option value="Boardinghouse">Boardinghouse</option>
            </select>
            <select name="maxPrice" class="form-control">
              <option value="50000">Any Budget</option>
              <option value="5000">Up to ₱5,000</option>
              <option value="10000">Up to ₱10,000</option>
              <option value="15000">Up to ₱15,000</option>
            </select>
            <button type="submit" class="btn btn-primary">Search</button>
          </form>
        </div>

        <div class="hero-art-card">
          <img
            src="./images/login-banner.png"
            alt="LeaseBilis Verified Residential Leasing"
            style="width: 100%; height: auto; display: block; border-radius: 12px; object-fit: cover;"
          />
          <div style="display:flex; justify-content:space-between; margin-top:0.85rem; font-size:0.8rem; color:rgba(255,255,255,0.88);">
            <span>✓ 100% ID-Verified Landlords</span>
            <span>✓ Zero Hidden Broker Fees</span>
          </div>
        </div>
      </div>
    </section>

    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <div>
            <h2 class="text-xl">Featured Verified Units</h2>
            <p class="text-sm text-muted">Hand-picked listings ready for immediate viewing and digital application.</p>
          </div>
          <a href="./explore.html" class="btn btn-outline">Browse All Units →</a>
        </div>

        <div class="grid-3">
          ${featured.map((p) => renderPropertyCard(p, favorites.includes(p.id))).join('')}
        </div>
      </div>
    </section>

    <section class="page-section" style="padding-top:0.5rem;">
      <div class="container">
        <div class="grid-3">
          <div class="card card-body">
            <span class="badge badge-green" style="margin-bottom:0.6rem;">01. Discover</span>
            <h3 class="text-base" style="margin-bottom:0.35rem;">Smart Filters & Map View</h3>
            <p class="text-sm text-secondary">Compare verified units side-by-side on the interactive neighborhood map with upfront move-in estimates.</p>
          </div>
          <div class="card card-body">
            <span class="badge badge-green" style="margin-bottom:0.6rem;">02. Apply</span>
            <h3 class="text-base" style="margin-bottom:0.35rem;">One-Click Lease Applications</h3>
            <p class="text-sm text-secondary">Submit your move-in date, lease term, and direct message to landlords without messy back-and-forth.</p>
          </div>
          <div class="card card-body">
            <span class="badge badge-green" style="margin-bottom:0.6rem;">03. Manage</span>
            <h3 class="text-base" style="margin-bottom:0.35rem;">Digital Contracts & Payments</h3>
            <p class="text-sm text-secondary">Access signed lease agreements and settle monthly rent via GCash, Maya, or bank transfer in one dashboard.</p>
          </div>
        </div>
      </div>
    </section>
  `;

  container.querySelector('#hero-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const params = new URLSearchParams({
      search: fd.get('search') || '',
      type: fd.get('type') || 'All',
      maxPrice: fd.get('maxPrice') || '50000'
    });
    window.location.href = `./explore.html?${params.toString()}`;
  });
});
