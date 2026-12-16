import { mockProperties } from '../data/mockProperties.js';
import { initialUserData } from '../data/mockUserData.js';
import { apiRequest } from '../api/client.js';

const STORAGE_KEY = 'leasebilis_mpa_state_v7';
const TAB_SESSION_KEY = 'leasebilis_tab_session_v1';
const LAST_SESSION_KEY = 'leasebilis_last_session_v1';

const OCCUPIED_LEASE_STATUSES = new Set(['Active', 'Move-Out Requested']);

function isLeaseOccupyingUnit(lease) {
  return OCCUPIED_LEASE_STATUSES.has(lease?.status || 'Active');
}

function calculateLeaseEndDate(startDateStr, termMonths) {
  const base = startDateStr ? new Date(`${startDateStr}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return '';
  const months = Number(termMonths) || 12;
  const target = new Date(base.getFullYear(), base.getMonth() + months, base.getDate());
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function reconcilePropertiesWithLeases(propertiesList, leasesList) {
  const occupyingLeases = (Array.isArray(leasesList) ? leasesList : []).filter(isLeaseOccupyingUnit);
  const activePropIds = new Set(occupyingLeases.map((l) => String(l.propertyId)));
  const activePropTitles = new Set(
    occupyingLeases.map((l) => (l.propertyTitle || '').trim().toLowerCase())
  );

  return propertiesList.map((p) => {
    const hasActive =
      activePropIds.has(String(p.id)) ||
      activePropTitles.has((p.title || '').trim().toLowerCase());

    if (hasActive) {
      return { ...p, available: false, status: 'Leased' };
    }
    if (p.status === 'Leased') {
      return { ...p, available: true, status: 'Available' };
    }
    return p;
  });
}

function loadTabSession(fallbackUser) {
  try {
    const tabRaw = sessionStorage.getItem(TAB_SESSION_KEY);
    if (tabRaw) {
      const parsedTab = JSON.parse(tabRaw);
      if (parsedTab && typeof parsedTab.isAuthenticated === 'boolean') {
        return parsedTab;
      }
    }

    const lastRaw = localStorage.getItem(LAST_SESSION_KEY);
    if (lastRaw) {
      const parsedLast = JSON.parse(lastRaw);
      if (parsedLast && parsedLast.isAuthenticated) {
        sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify(parsedLast));
        return parsedLast;
      }
    }
  } catch (err) {
    console.warn('Could not load tab session:', err);
  }

  const initialUser = fallbackUser
    ? structuredClone(fallbackUser)
    : { name: 'Guest', email: '', role: 'tenant', isAuthenticated: false };
  try {
    sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify(initialUser));
  } catch {
    // Ignore storage errors
  }
  return initialUser;
}

function saveTabSession(user) {
  try {
    sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify(user));
    if (user?.isAuthenticated) {
      localStorage.setItem(LAST_SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(LAST_SESSION_KEY);
    }
  } catch (err) {
    console.warn('Could not save tab session:', err);
  }
}

function loadInitialState() {
  const defaultUserData = structuredClone(initialUserData);
  const activeUser = loadTabSession(defaultUserData.currentUser);
  const baseState = {
    properties: structuredClone(mockProperties),
    ...defaultUserData,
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

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const loadedLeases = Array.isArray(parsed.leases) ? parsed.leases : baseState.leases;
      const loadedProps =
        Array.isArray(parsed.properties) && parsed.properties.length > 0
          ? parsed.properties
          : baseState.properties;

      return {
        ...baseState,
        ...parsed,
        properties: reconcilePropertiesWithLeases(loadedProps, loadedLeases),
        leases: loadedLeases,
        applications: Array.isArray(parsed.applications)
          ? parsed.applications
          : baseState.applications,
        payments: Array.isArray(parsed.payments) ? parsed.payments : baseState.payments,
        threads: Array.isArray(parsed.threads) ? parsed.threads : baseState.threads,
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : baseState.favorites,
        filters: {
          ...baseState.filters,
          ...(parsed.filters || {})
        },
        currentUser: activeUser
      };
    }
  } catch (err) {
    console.warn('Could not load saved state:', err);
  }

  return {
    ...baseState,
    properties: reconcilePropertiesWithLeases(baseState.properties, baseState.leases),
    currentUser: activeUser
  };
}

class Store {
  constructor() {
    this.state = loadInitialState();
    this.listeners = new Set();

    // Auto-refresh open Tenant & Landlord tabs when listings, applications, or leases change
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY && e.newValue) {
          try {
            const incoming = JSON.parse(e.newValue);
            const nextLeases = Array.isArray(incoming.leases) ? incoming.leases : this.state.leases;
            const nextProps = Array.isArray(incoming.properties)
              ? reconcilePropertiesWithLeases(incoming.properties, nextLeases)
              : this.state.properties;

            this.state = {
              ...this.state,
              ...incoming,
              properties: nextProps,
              leases: nextLeases,
              currentUser: this.state.currentUser
            };
            this.listeners.forEach((fn) => fn(this.state));
          } catch (err) {
            console.warn('Could not sync state across tabs:', err);
          }
        }
      });

      window.addEventListener('leasebilis:session-expired', () => {
        if (this.state.currentUser?.isAuthenticated) {
          this.logout();
          window.location.href = './login.html';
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
      const { currentUser, ...sharedState } = this.state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sharedState));
    } catch (err) {
      console.warn('Could not persist state:', err);
    }
  }

  notify() {
    this.persist();
    this.listeners.forEach((fn) => fn(this.state));
  }

  isPropertyAvailable(propertyOrId) {
    const prop =
      typeof propertyOrId === 'object' && propertyOrId !== null
        ? propertyOrId
        : this.state.properties.find((p) => String(p.id) === String(propertyOrId));

    if (!prop) return false;
    if (prop.available === false || prop.status === 'Leased') return false;

    const propTitle = (prop.title || '').trim().toLowerCase();
    const hasOccupyingLease = (this.state.leases || []).some(
      (l) =>
        isLeaseOccupyingUnit(l) &&
        (String(l.propertyId) === String(prop.id) ||
          (propTitle && (l.propertyTitle || '').trim().toLowerCase() === propTitle))
    );

    return !hasOccupyingLease;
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
          available: item.available !== undefined ? Boolean(item.available) : true,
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
        this.state.properties = reconcilePropertiesWithLeases(
          [...newFromBackend, ...this.state.properties],
          this.state.leases
        );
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
    saveTabSession(this.state.currentUser);
    this.notify();
  }

  register({ name, email, role }) {
    this.state.currentUser = {
      name: (name && name.trim()) || 'LeaseBilis User',
      email: (email || '').trim(),
      role: role || 'tenant',
      isAuthenticated: true
    };
    saveTabSession(this.state.currentUser);
    this.notify();
  }

  logout() {
    this.state.currentUser = {
      name: 'Guest',
      email: '',
      role: 'tenant',
      isAuthenticated: false
    };
    saveTabSession(this.state.currentUser);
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
    saveTabSession(this.state.currentUser);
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
    if (!property || !this.isPropertyAvailable(property)) return null;

    const newApp = {
      id: `app-${Date.now().toString().slice(-4)}`,
      propertyId: property.id,
      propertyTitle: property.title,
      applicantName: this.state.currentUser.name || 'Tenant Applicant',
      applicantEmail: (this.state.currentUser.email || '').trim(),
      landlordName: property.landlordName || 'Verified Owner',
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
    const targetApp = this.state.applications.find((app) => app.id === appId);

    this.state.applications = this.state.applications.map((app) =>
      app.id === appId ? { ...app, status } : app
    );

    // When Landlord accepts/approves, mark the property Not Available and generate the Active Lease
    if ((status === 'Approved' || status === 'Accepted') && targetApp) {
      this.state.properties = this.state.properties.map((p) =>
        p.id === targetApp.propertyId ||
        (p.title || '').trim().toLowerCase() === (targetApp.propertyTitle || '').trim().toLowerCase()
          ? { ...p, available: false, status: 'Leased' }
          : p
      );

      const alreadyExists = this.state.leases.some((l) => l.applicationId === targetApp.id);

      if (!alreadyExists) {
        const property = this.state.properties.find((p) => p.id === targetApp.propertyId);
        const startDate = targetApp.moveInDate || new Date().toISOString().slice(0, 10);
        const termMonths = Number(targetApp.termMonths || 12);
        const endDate = calculateLeaseEndDate(startDate, termMonths);

        const landlordName =
          property?.landlordName ||
          targetApp.landlordName ||
          this.state.currentUser.name ||
          'Verified Owner';
        const landlordEmail = (
          property?.landlordEmail ||
          targetApp.landlordEmail ||
          this.state.currentUser.email ||
          ''
        ).trim();

        const newLease = {
          id: `lease-${Date.now().toString().slice(-4)}`,
          contractNumber: `LB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          applicationId: targetApp.id,
          propertyId: targetApp.propertyId,
          propertyTitle: targetApp.propertyTitle || property?.title || 'Leased Unit',
          location: property?.location || 'Naga City',
          tenantName: targetApp.applicantName || 'Tenant',
          tenantEmail: (targetApp.applicantEmail || '').trim(),
          landlordName,
          landlordEmail,
          monthlyRent: Number(targetApp.monthlyRent || property?.price || 0),
          depositMonths: Number(property?.depositMonths || 2),
          advanceMonths: Number(property?.advanceMonths || 1),
          startDate,
          endDate,
          nextDueDate: startDate,
          termMonths,
          status: 'Active',
          signedAt: new Date().toISOString().slice(0, 10)
        };

        this.state.leases = [newLease, ...this.state.leases];

        const initialBill = {
          id: `pay-${Date.now().toString().slice(-4)}`,
          leaseId: newLease.id,
          propertyId: newLease.propertyId,
          propertyTitle: newLease.propertyTitle,
          tenantName: newLease.tenantName,
          tenantEmail: newLease.tenantEmail,
          landlordEmail: newLease.landlordEmail,
          period: `Month 1 (${startDate})`,
          description: `1st Month Rent — ${newLease.propertyTitle}`,
          amount: newLease.monthlyRent,
          dueDate: startDate,
          status: 'Due',
          method: ''
        };

        this.state.payments = [initialBill, ...this.state.payments];
      }
    }

    this.notify();
  }

  requestMoveOut(leaseId, reason = 'Tenant requested early move-out') {
    const today = new Date().toISOString().slice(0, 10);
    this.state.leases = this.state.leases.map((lease) =>
      lease.id === leaseId
        ? {
            ...lease,
            status: 'Move-Out Requested',
            moveOutRequestedAt: today,
            moveOutReason: reason
          }
        : lease
    );
    this.notify();
  }

  deactivateLease(leaseId, reason = 'Early Move-Out / Mutual Termination') {
    const targetLease = this.state.leases.find((l) => l.id === leaseId);
    if (!targetLease) return;

    const today = new Date().toISOString().slice(0, 10);

    this.state.leases = this.state.leases.map((lease) =>
      lease.id === leaseId
        ? {
            ...lease,
            status: 'Terminated',
            endedAt: today,
            endDate: today,
            terminationReason: reason
          }
        : lease
    );

    const updatedLeases = this.state.leases;
    const targetTitleKey = (targetLease.propertyTitle || '').trim().toLowerCase();

    this.state.properties = reconcilePropertiesWithLeases(
      this.state.properties.map((p) =>
        String(p.id) === String(targetLease.propertyId) ||
        (targetTitleKey && (p.title || '').trim().toLowerCase() === targetTitleKey)
          ? { ...p, available: true, status: 'Available' }
          : p
      ),
      updatedLeases
    );

    this.notify();
  }

  getMyLeases() {
    const { leases, currentUser } = this.state;
    if (!currentUser?.isAuthenticated) return [];
    const email = (currentUser.email || '').trim().toLowerCase();
    const name = (currentUser.name || '').trim().toLowerCase();

    return leases.filter((lease) => {
      if (currentUser.role === 'landlord') {
        if (lease.landlordEmail && email) {
          return lease.landlordEmail.trim().toLowerCase() === email;
        }
        if (lease.landlordName && name) {
          return lease.landlordName.trim().toLowerCase() === name;
        }
        return false;
      }

      if (lease.tenantEmail && email) {
        return lease.tenantEmail.trim().toLowerCase() === email;
      }
      if (lease.tenantName && name) {
        return lease.tenantName.trim().toLowerCase() === name;
      }
      return false;
    });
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
      available: true,
      status: 'Available',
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