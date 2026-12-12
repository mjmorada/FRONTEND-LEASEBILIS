import { mockProperties } from '../data/mockProperties.js';
import { initialUserData } from '../data/mockUserData.js';
import { apiRequest } from '../api/client.js';

const STORAGE_KEY = 'leasebilis_mpa_state_v7';

function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (err) {
    console.warn('Could not load saved state:', err);
  }

  return {
    properties: structuredClone(mockProperties),
    ...structuredClone(initialUserData),
    filters: {
      search: '',
      type: 'All',
      maxPrice: 50000,
      verifiedOnly: false,
      petFriendlyOnly: false,
      sortBy: 'recommended'
    },
    selectedMapPropertyId: mockProperties[0]?.id || null,
    activeThreadId: initialUserData.threads[0]?.id || null,
    activeLeasesTab: 'leases'
  };
}

class Store {
  constructor() {
    this.state = loadInitialState();
    this.listeners = new Set();

    // Auto-refresh open Tenant tabs when a Landlord posts or updates a listing
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY && e.newValue) {
          try {
            this.state = JSON.parse(e.newValue);
            this.listeners.forEach((fn) => fn(this.state));
          } catch (err) {
            console.warn('Could not sync state across tabs:', err);
          }
        }
      });
    }

    // Pull any landlord properties saved on the Render backend
    this.syncPropertiesFromBackend();
  }

  getState() {
    return this.state;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.warn('Could not persist state:', err);
    }
  }

  notify() {
    this.persist();
    this.listeners.forEach((fn) => fn(this.state));
  }

  async syncPropertiesFromBackend() {
    try {
      const data = await apiRequest('/properties', { method: 'GET' });
      const remoteList = Array.isArray(data)
        ? data
        : Array.isArray(data?.properties)
        ? data.properties
        : Array.isArray(data?.data)
        ? data.data
        : null;

      if (!remoteList || remoteList.length === 0) return;

      const existingIds = new Set(this.state.properties.map((p) => String(p.id)));
      const existingKeys = new Set(
        this.state.properties.map(
          (p) => `${(p.title || '').trim().toLowerCase()}|${(p.location || '').trim().toLowerCase()}`
        )
      );

      const newFromBackend = remoteList
        .filter((item) => {
          const idMatch = item.id && existingIds.has(String(item.id));
          const key = `${(item.title || '').trim().toLowerCase()}|${(item.location || '').trim().toLowerCase()}`;
          return !idMatch && !existingKeys.has(key);
        })
        .map((item) => ({
          id: item.id || `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: item.title || 'Untitled Property',
          location: item.location || 'Naga City',
          city: item.city || 'Naga City',
          type: item.type || 'Apartment',
          price: Number(item.price || 0),
          bedrooms: Number(item.bedrooms || 1),
          bathrooms: Number(item.bathrooms || 1),
          areaSqm: Number(item.areaSqm || item.area_sqm || 24),
          furnished: item.furnished || 'Semi-Furnished',
          verified: item.verified !== undefined ? Boolean(item.verified) : true,
          petFriendly: Boolean(item.petFriendly || item.pet_friendly),
          rating: Number(item.rating || 5.0),
          minTermMonths: Number(item.minTermMonths || item.min_term_months || 6),
          depositMonths: Number(item.depositMonths || 2),
          advanceMonths: Number(item.advanceMonths || 1),
          landlordName: item.landlordName || item.landlord_name || 'Verified Owner',
          landlordEmail: (item.landlordEmail || item.landlord_email || '').trim(),
          landlordResponse: item.landlordResponse || 'Replies within 1 hour',
          variant: (item.type || 'apartment').toLowerCase(),
          coords: item.coords || {
            x: 50,
            y: 50,
            lat: Number(item.lat || 13.6240),
            lng: Number(item.lng || 123.1850)
          },
          amenities: Array.isArray(item.amenities)
            ? item.amenities
            : ['24/7 Security', 'Fiber Ready', 'Digital Contract'],
          description: item.description || ''
        }));

      if (newFromBackend.length > 0) {
        this.state.properties = [...newFromBackend, ...this.state.properties];
        this.notify();
      }
    } catch {
      // Backend /properties endpoint optional; keep localStorage listings working
    }
  }

  async syncListingToBackend(newProp) {
    try {
      const created = await apiRequest('/properties', {
        method: 'POST',
        body: newProp
      });
      const savedId = created?.id || created?.property?.id;
      if (savedId && savedId !== newProp.id) {
        this.state.properties = this.state.properties.map((p) =>
          p.id === newProp.id ? { ...p, id: savedId } : p
        );
        this.notify();
      }
    } catch {
      // Saved locally in localStorage even if backend route is unavailable
    }
  }

  login({ name, email, role }) {
    const safeEmail = (email || '').trim();
    const nameFromEmail = safeEmail.split('@')[0].replace(/[._-]/g, ' ');
    const formattedName = nameFromEmail
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ');

    this.state.currentUser = {
      name: (name && name.trim()) || formattedName || 'LeaseBilis User',
      email: safeEmail,
      role: role || this.state.currentUser.role || 'tenant',
      isAuthenticated: true
    };
    this.notify();
  }

  register({ name, email, role }) {
    this.state.currentUser = {
      name: (name && name.trim()) || 'LeaseBilis User',
      email: (email || '').trim(),
      role: role || 'tenant',
      isAuthenticated: true
    };
    this.notify();
  }

  logout() {
    this.state.currentUser = {
      name: 'Guest',
      email: '',
      role: 'tenant',
      isAuthenticated: false
    };
    this.notify();
  }

  setFilter(patch) {
    this.state.filters = { ...this.state.filters, ...patch };
    this.notify();
  }

  resetFilters() {
    this.state.filters = {
      search: '',
      type: 'All',
      maxPrice: 50000,
      verifiedOnly: false,
      petFriendlyOnly: false,
      sortBy: 'recommended'
    };
    this.notify();
  }

  toggleFavorite(propertyId) {
    const exists = this.state.favorites.includes(propertyId);
    this.state.favorites = exists
      ? this.state.favorites.filter((id) => id !== propertyId)
      : [...this.state.favorites, propertyId];
    this.notify();
    return !exists;
  }

  toggleRole() {
    this.state.currentUser.role =
      this.state.currentUser.role === 'tenant' ? 'landlord' : 'tenant';
    this.notify();
    return this.state.currentUser.role;
  }

  setSelectedMapProperty(id) {
    this.state.selectedMapPropertyId = id;
    this.notify();
  }

  setActiveLeasesTab(tab) {
    this.state.activeLeasesTab = tab;
    this.notify();
  }

  setActiveThread(threadId) {
    this.state.activeThreadId = threadId;
    const thread = this.state.threads.find((t) => t.id === threadId);
    if (thread) thread.unread = 0;
    this.notify();
  }

  submitApplication({ propertyId, moveInDate, termMonths, notes }) {
    const property = this.state.properties.find((p) => p.id === propertyId);
    if (!property) return null;

    const newApp = {
      id: `app-${Date.now().toString().slice(-4)}`,
      propertyId: property.id,
      propertyTitle: property.title,
      applicantName: this.state.currentUser.name || 'Guest Applicant',
      applicantEmail: (this.state.currentUser.email || '').trim(),
      landlordEmail: (property.landlordEmail || '').trim(),
      moveInDate,
      termMonths: Number(termMonths),
      monthlyRent: property.price,
      notes: notes || '',
      status: 'Pending',
      submittedAt: new Date().toISOString().slice(0, 10)
    };
    this.state.applications = [newApp, ...this.state.applications];
    this.notify();
    return newApp;
  }

  updateApplicationStatus(appId, status) {
    this.state.applications = this.state.applications.map((app) =>
      app.id === appId ? { ...app, status } : app
    );
    this.notify();
  }

  payBill(paymentId, method) {
    this.state.payments = this.state.payments.map((pay) =>
      pay.id === paymentId ? { ...pay, status: 'Paid', method } : pay
    );
    this.notify();
  }

  addListing(listingInput) {
    const newProp = {
      id: `prop-${Date.now().toString().slice(-4)}`,
      title: listingInput.title,
      location: listingInput.location,
      city: listingInput.city || 'Naga City',
      type: listingInput.type,
      price: Number(listingInput.price),
      bedrooms: Number(listingInput.bedrooms),
      bathrooms: Number(listingInput.bathrooms),
      areaSqm: Number(listingInput.areaSqm),
      furnished: listingInput.furnished,
      verified: true,
      petFriendly: Boolean(listingInput.petFriendly),
      rating: 5.0,
      minTermMonths: Number(listingInput.minTermMonths || 12),
      depositMonths: 2,
      advanceMonths: 1,
      landlordName: this.state.currentUser.name || 'Verified Owner',
      landlordEmail: (this.state.currentUser.email || '').trim(),
      landlordResponse: 'Replies within 1 hour',
      variant: (listingInput.type || 'apartment').toLowerCase(),
      coords: listingInput.coords || {
        x: Math.floor(25 + Math.random() * 55),
        y: Math.floor(22 + Math.random() * 56),
        lat: 13.6240 + (Math.random() - 0.5) * 0.015,
        lng: 123.1850 + (Math.random() - 0.5) * 0.015
      },
      amenities: ['24/7 Security', 'Fiber Ready', 'Digital Contract'],
      description: listingInput.description
    };

    this.state.properties = [newProp, ...this.state.properties];
    this.notify();
    this.syncListingToBackend(newProp);
    return newProp;
  }

  getMyProperties() {
    const { properties, currentUser } = this.state;
    if (!currentUser?.isAuthenticated) return [];
    const ownerEmail = (currentUser.email || '').trim().toLowerCase();
    const ownerName = (currentUser.name || '').trim().toLowerCase();

    return properties.filter((p) => {
      if (p.landlordEmail) {
        return p.landlordEmail.trim().toLowerCase() === ownerEmail;
      }
      if (p.landlordName && ownerName) {
        return p.landlordName.trim().toLowerCase() === ownerName;
      }
      return false;
    });
  }

  sendMessage(threadId, text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    this.state.threads = this.state.threads.map((t) =>
      t.id === threadId
        ? { ...t, messages: [...t.messages, { sender: 'me', text: trimmed, time: now }] }
        : t
    );
    this.notify();
  }

  startOrOpenThread(property) {
    let existing = this.state.threads.find((t) => t.propertyId === property.id);
    if (!existing) {
      existing = {
        id: `thread-${Date.now().toString().slice(-4)}`,
        participant: property.landlordName,
        roleLabel: property.verified ? 'Verified Landlord' : 'Landlord',
        propertyId: property.id,
        propertyTitle: property.title,
        unread: 0,
        messages: [
          {
            sender: 'them',
            text: `Hi! Thanks for checking out ${property.title}. Feel free to ask about move-in dates or viewing schedules.`,
            time: 'Just now'
          }
        ]
      };
      this.state.threads = [existing, ...this.state.threads];
    }
    this.state.activeThreadId = existing.id;
    this.notify();
    return existing.id;
  }

  getFilteredProperties() {
    const { properties, filters } = this.state;
    const q = filters.search.trim().toLowerCase();

    const filtered = properties.filter((p) => {
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q);
      const matchesType = filters.type === 'All' || p.type === filters.type;
      const matchesPrice = p.price <= Number(filters.maxPrice);
      const matchesVerified = !filters.verifiedOnly || p.verified;
      const matchesPet = !filters.petFriendlyOnly || p.petFriendly;
      return matchesSearch && matchesType && matchesPrice && matchesVerified && matchesPet;
    });

    if (filters.sortBy === 'price-asc') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (filters.sortBy === 'price-desc') {
      filtered.sort((a, b) => b.price - a.price);
    } else if (filters.sortBy === 'rating') {
      filtered.sort((a, b) => b.rating - a.rating);
    }

    return filtered;
  }
}

export const store = new Store();