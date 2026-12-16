import { mockProperties } from '../data/mockProperties.js';
import { initialUserData } from '../data/mockUserData.js';
import { apiRequest } from '../api/client.js';

const SHARED_DATA_KEY = 'leasebilis_mpa_state_v7';
const TAB_SESSION_KEY = 'leasebilis_tab_session_v1';
const LAST_SESSION_KEY = 'leasebilis_last_session_v1';
const ROLES_STORAGE_KEY = 'leasebilis_account_roles_v1';
const ADMIN_STORAGE_KEY = 'leasebilis_admin_state_v1';

const GUEST_USER = {
  name: 'Guest',
  email: '',
  role: 'tenant',
  isAuthenticated: false
};

const NAGA_BARANGAY_COORDS = [
  { keywords: ['francia'], lat: 13.6303, lng: 123.1913 },
  { keywords: ['liboton'], lat: 13.6376, lng: 123.1902 },
  { keywords: ['magsaysay'], lat: 13.6280, lng: 123.1993 },
  { keywords: ['peñafrancia', 'penafrancia'], lat: 13.6335, lng: 123.1865 },
  { keywords: ['triangulo'], lat: 13.6178, lng: 123.1886 },
  { keywords: ['concepcion'], lat: 13.6195, lng: 123.2045 },
  { keywords: ['pacol'], lat: 13.6490, lng: 123.2260 },
  { keywords: ['san felipe'], lat: 13.6455, lng: 123.2015 },
  { keywords: ['bagumbayan'], lat: 13.6352, lng: 123.1818 },
  { keywords: ['centro', 'diversion', 'panganiban'], lat: 13.6238, lng: 123.1856 }
];

function getNagaCoords(locationText = '') {
  const lower = locationText.toLowerCase();
  const jitterLat = (Math.random() - 0.5) * 0.004;
  const jitterLng = (Math.random() - 0.5) * 0.004;

  for (const spot of NAGA_BARANGAY_COORDS) {
    if (spot.keywords.some((kw) => lower.includes(kw))) {
      return {
        x: Math.floor(25 + Math.random() * 55),
        y: Math.floor(22 + Math.random() * 56),
        lat: Number((spot.lat + jitterLat).toFixed(5)),
        lng: Number((spot.lng + jitterLng).toFixed(5))
      };
    }
  }

  return {
    x: Math.floor(25 + Math.random() * 55),
    y: Math.floor(22 + Math.random() * 56),
    lat: Number((13.6240 + (Math.random() - 0.5) * 0.015).toFixed(5)),
    lng: Number((123.1850 + (Math.random() - 0.5) * 0.015).toFixed(5))
  };
}

function getAdminSettingsSafe() {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return { requireListingApproval: false, autoVerifyLandlords: false, allowNewRegistrations: true };
    const parsed = JSON.parse(raw);
    return parsed.settings || {};
  } catch {
    return {};
  }
}

function getAdminUserByEmail(email) {
  try {
    const key = (email || '').trim().toLowerCase();
    if (!key) return null;
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return (parsed.users || []).find((u) => (u.email || '').trim().toLowerCase() === key) || null;
  } catch {
    return null;
  }
}

function recordUserInDirectory({ name, email, role, phone }) {
  const cleanEmail = (email || '').trim();
  if (!cleanEmail || cleanEmail.toLowerCase() === 'demo@leasebilis.ph') return;

  try {
    const roleMap = JSON.parse(localStorage.getItem(ROLES_STORAGE_KEY) || '{}');
    roleMap[cleanEmail.toLowerCase()] = role || 'tenant';
    localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(roleMap));
  } catch {
    // Ignore storage error
  }

  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    const adminData = raw ? JSON.parse(raw) : { users: [], reports: [], settings: {} };
    if (!Array.isArray(adminData.users)) adminData.users = [];

    const existingIdx = adminData.users.findIndex(
      (u) => (u.email || '').trim().toLowerCase() === cleanEmail.toLowerCase()
    );

    const autoVerify = Boolean(adminData.settings?.autoVerifyLandlords);

    if (existingIdx === -1) {
      adminData.users.unshift({
        id: `usr-${Date.now().toString().slice(-5)}`,
        name: (name || '').trim() || cleanEmail.split('@')[0],
        email: cleanEmail,
        phone: (phone || '').trim(),
        role: role || 'tenant',
        verified: role === 'admin' || (role === 'landlord' && autoVerify),
        status: 'active',
        joinedAt: new Date().toISOString().slice(0, 10)
      });
    } else {
      adminData.users[existingIdx] = {
        ...adminData.users[existingIdx],
        name: (name || '').trim() || adminData.users[existingIdx].name,
        role: role || adminData.users[existingIdx].role
      };
    }

    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(adminData));
  } catch {
    // Ignore storage error
  }
}

function loadTabSession() {
  try {
    // 1. Check this specific tab's isolated session first
    const tabRaw = sessionStorage.getItem(TAB_SESSION_KEY);
    if (tabRaw) {
      const parsedTab = JSON.parse(tabRaw);
      if (parsedTab && typeof parsedTab.isAuthenticated === 'boolean') {
        return parsedTab;
      }
    }

    // 2. For a newly opened tab, inherit the last active session from localStorage
    const lastRaw = localStorage.getItem(LAST_SESSION_KEY);
    if (lastRaw) {
      const parsedLast = JSON.parse(lastRaw);
      if (parsedLast && parsedLast.isAuthenticated) {
        sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify(parsedLast));
        return parsedLast;
      }
    }
  } catch {
    // Ignore storage errors
  }

  return structuredClone(GUEST_USER);
}

function saveTabSession(user, updateSharedLastSession = true) {
  try {
    sessionStorage.setItem(TAB_SESSION_KEY, JSON.stringify(user));
    if (updateSharedLastSession) {
      if (user?.isAuthenticated) {
        localStorage.setItem(LAST_SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(LAST_SESSION_KEY);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function getUserFavoritesKey(user) {
  const email = (user?.email || '').trim().toLowerCase();
  return user?.isAuthenticated && email ? email : 'guest';
}

function loadInitialState() {
  const activeUser = loadTabSession();
  let shared = null;

  try {
    const saved = localStorage.getItem(SHARED_DATA_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.properties)) {
        shared = parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load saved state:', err);
  }

  const base = shared || {
    properties: structuredClone(mockProperties),
    leases: structuredClone(initialUserData.leases),
    applications: structuredClone(initialUserData.applications),
    payments: structuredClone(initialUserData.payments),
    threads: structuredClone(initialUserData.threads),
    favoritesByUser: {
      'demo@leasebilis.ph': ['prop-107', 'prop-108']
    }
  };

  if (!base.favoritesByUser || typeof base.favoritesByUser !== 'object') {
    base.favoritesByUser = {
      'demo@leasebilis.ph': ['prop-107', 'prop-108']
    };
  }

  const favKey = getUserFavoritesKey(activeUser);
  const userFavorites = Array.isArray(base.favoritesByUser[favKey])
    ? base.favoritesByUser[favKey]
    : [];

  return {
    properties: base.properties,
    leases: base.leases || [],
    applications: base.applications || [],
    payments: base.payments || [],
    threads: base.threads || [],
    favoritesByUser: base.favoritesByUser,
    favorites: userFavorites,
    currentUser: activeUser,
    filters: {
      search: '',
      type: 'All',
      maxPrice: 50000,
      verifiedOnly: false,
      petFriendlyOnly: false,
      sortBy: 'recommended'
    },
    selectedMapPropertyId: base.properties[0]?.id || null,
    activeThreadId: null,
    activeLeasesTab: 'leases'
  };
}

class Store {
  constructor() {
    this.state = loadInitialState();
    this.listeners = new Set();

    if (typeof window !== 'undefined') {
      // Sync ONLY shared catalog/transactions across tabs — never overwrite this tab's currentUser
      window.addEventListener('storage', (e) => {
        if (e.key === SHARED_DATA_KEY && e.newValue) {
          try {
            const incoming = JSON.parse(e.newValue);
            const favKey = getUserFavoritesKey(this.state.currentUser);
            const favoritesByUser = incoming.favoritesByUser || this.state.favoritesByUser || {};

            this.state = {
              ...this.state,
              properties: Array.isArray(incoming.properties) ? incoming.properties : this.state.properties,
              leases: Array.isArray(incoming.leases) ? incoming.leases : this.state.leases,
              applications: Array.isArray(incoming.applications) ? incoming.applications : this.state.applications,
              payments: Array.isArray(incoming.payments) ? incoming.payments : this.state.payments,
              threads: Array.isArray(incoming.threads) ? incoming.threads : this.state.threads,
              favoritesByUser,
              favorites: Array.isArray(favoritesByUser[favKey]) ? favoritesByUser[favKey] : []
            };
            this.listeners.forEach((fn) => fn(this.state));
          } catch (err) {
            console.warn('Could not sync shared catalog across tabs:', err);
          }
        }

        // If an Admin suspends or changes the role of this tab's signed-in user in another tab, enforce immediately
        if (e.key === ADMIN_STORAGE_KEY && this.state.currentUser?.isAuthenticated) {
          const adminRec = getAdminUserByEmail(this.state.currentUser.email);
          if (adminRec) {
            if (adminRec.status === 'suspended') {
              this.logout(false);
              window.location.href = './login.html';
            } else if (adminRec.role && adminRec.role !== this.state.currentUser.role) {
              this.state.currentUser = { ...this.state.currentUser, role: adminRec.role };
              saveTabSession(this.state.currentUser, false);
              this.listeners.forEach((fn) => fn(this.state));
            }
          }
        }
      });

      // Handle 401 token expiry cleanly so UI never stays stuck in a ghost session
      window.addEventListener('leasebilis:session-expired', () => {
        if (this.state.currentUser?.isAuthenticated) {
          this.logout(true);
          window.location.href = './login.html';
        }
      });
    }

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
      // Persist shared domain data to localStorage (excluding tab-specific currentUser/filters)
      const sharedPayload = {
        properties: this.state.properties,
        leases: this.state.leases,
        applications: this.state.applications,
        payments: this.state.payments,
        threads: this.state.threads,
        favoritesByUser: this.state.favoritesByUser
      };
      localStorage.setItem(SHARED_DATA_KEY, JSON.stringify(sharedPayload));
    } catch (err) {
      console.warn('Could not persist shared state:', err);
    }
  }

  notify() {
    this.persist();
    this.listeners.forEach((fn) => fn(this.state));
  }

  async syncPropertiesFromBackend() {
    const endpoints = ['/properties', '/api/properties'];
    for (const ep of endpoints) {
      try {
        const data = await apiRequest(ep, { method: 'GET' });
        const remoteList = Array.isArray(data)
          ? data
          : Array.isArray(data?.properties)
          ? data.properties
          : Array.isArray(data?.data)
          ? data.data
          : null;

        if (!remoteList) continue;
        if (remoteList.length === 0) return;

        const existingById = new Map(this.state.properties.map((p) => [String(p.id), p]));
        const existingByKey = new Map(
          this.state.properties.map((p) => [
            `${(p.title || '').trim().toLowerCase()}|${(p.location || '').trim().toLowerCase()}`,
            p
          ])
        );

        let addedCount = 0;
        const merged = [...this.state.properties];

        for (const item of remoteList) {
          const idStr = item.id ? String(item.id) : '';
          const key = `${(item.title || '').trim().toLowerCase()}|${(item.location || '').trim().toLowerCase()}`;
          const existing = (idStr && existingById.get(idStr)) || existingByKey.get(key);

          const remotePhoto =
            item.image || (Array.isArray(item.images) ? item.images[0] : '') || '';

          if (existing) {
            if (!existing.image && remotePhoto) {
              existing.image = remotePhoto;
              existing.images = [remotePhoto];
              addedCount++;
            }
            continue;
          }

          merged.unshift({
            id: idStr || `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: item.title || 'Untitled Property',
            location: item.location || 'Naga City',
            city: item.city || 'Naga City',
            type: item.type || 'Apartment',
            price: Number(item.price || 0),
            bedrooms: Number(item.bedrooms ?? 1),
            bathrooms: Number(item.bathrooms ?? 1),
            areaSqm: Number(item.areaSqm || item.area_sqm || 24),
            furnished: item.furnished || 'Semi-Furnished',
            verified: item.verified !== undefined ? Boolean(item.verified) : true,
            petFriendly: Boolean(item.petFriendly ?? item.pet_friendly),
            rating: Number(item.rating || 5.0),
            minTermMonths: Number(item.minTermMonths || item.min_term_months || 6),
            depositMonths: Number(item.depositMonths || 2),
            advanceMonths: Number(item.advanceMonths || 1),
            landlordName: item.landlordName || item.landlord_name || 'Verified Owner',
            landlordEmail: (item.landlordEmail || item.landlord_email || '').trim(),
            landlordResponse: item.landlordResponse || 'Replies within 1 hour',
            image: remotePhoto,
            images: remotePhoto ? [remotePhoto] : [],
            variant: (item.type || 'apartment').toLowerCase(),
            coords: item.coords || getNagaCoords(item.location || 'Naga City'),
            amenities: Array.isArray(item.amenities)
              ? item.amenities
              : ['24/7 Security', 'Fiber Ready', 'Digital Contract'],
            description: item.description || ''
          });
          addedCount++;
        }

        if (addedCount > 0) {
          this.state.properties = merged;
          this.notify();
        }
        return;
      } catch {
        // Try next endpoint or keep localStorage properties
      }
    }
  }

  async syncListingToBackend(newProp) {
    const endpoints = ['/properties', '/api/properties'];
    const { image, images, ...withoutHeavyImage } = newProp;

    const payloads = [
      newProp,
      {
        ...withoutHeavyImage,
        area_sqm: newProp.areaSqm,
        pet_friendly: newProp.petFriendly,
        min_term_months: newProp.minTermMonths,
        landlord_name: newProp.landlordName,
        landlord_email: newProp.landlordEmail
      },
      {
        title: newProp.title,
        location: newProp.location,
        city: newProp.city,
        type: newProp.type,
        price: newProp.price,
        bedrooms: newProp.bedrooms,
        bathrooms: newProp.bathrooms,
        description: newProp.description
      }
    ];

    for (const ep of endpoints) {
      for (const body of payloads) {
        try {
          const created = await apiRequest(ep, { method: 'POST', body });
          const savedId = created?.id || created?.property?.id || created?.data?.id;
          if (savedId && String(savedId) !== String(newProp.id)) {
            this.state.properties = this.state.properties.map((p) =>
              p.id === newProp.id ? { ...p, id: String(savedId) } : p
            );
            this.notify();
          }
          return true;
        } catch {
          // Try lighter payload or next endpoint
        }
      }
    }
    return false;
  }

  login({ name, email, role, phone }) {
    const safeEmail = (email || '').trim();
    const nameFromEmail = safeEmail.split('@')[0].replace(/[._-]/g, ' ');
    const formattedName = nameFromEmail
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ');

    const resolvedName = (name && name.trim()) || formattedName || 'LeaseBilis User';
    const resolvedRole = role || 'tenant';

    const nextUser = {
      name: resolvedName,
      email: safeEmail,
      role: resolvedRole,
      isAuthenticated: true
    };

    const favKey = getUserFavoritesKey(nextUser);
    const userFavorites = Array.isArray(this.state.favoritesByUser?.[favKey])
      ? this.state.favoritesByUser[favKey]
      : [];

    this.state.currentUser = nextUser;
    this.state.favorites = userFavorites;
    this.state.activeThreadId = null;
    this.state.activeLeasesTab = 'leases';

    saveTabSession(nextUser, true);

    recordUserInDirectory({
      name: resolvedName,
      email: safeEmail,
      role: resolvedRole,
      phone
    });

    this.notify();
  }

  register({ name, email, role, phone }) {
    this.login({ name, email, role: role || 'tenant', phone });
  }

  logout(clearSharedLastSession = true) {
    const guest = structuredClone(GUEST_USER);
    this.state.currentUser = guest;
    this.state.favorites = [];
    this.state.activeThreadId = null;
    this.state.activeLeasesTab = 'leases';

    saveTabSession(guest, clearSharedLastSession);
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
    const favKey = getUserFavoritesKey(this.state.currentUser);
    const currentList = Array.isArray(this.state.favoritesByUser?.[favKey])
      ? this.state.favoritesByUser[favKey]
      : [];
    const exists = currentList.includes(propertyId);
    const nextList = exists
      ? currentList.filter((id) => id !== propertyId)
      : [...currentList, propertyId];

    this.state.favoritesByUser = {
      ...(this.state.favoritesByUser || {}),
      [favKey]: nextList
    };
    this.state.favorites = nextList;
    this.notify();
    return !exists;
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
      applicantName: this.state.currentUser.name || 'Tenant Applicant',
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
    const photoUrl = (listingInput.image || '').trim();
    const adminSettings = getAdminSettingsSafe();
    const isVerified = !adminSettings.requireListingApproval;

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
      verified: isVerified,
      petFriendly: Boolean(listingInput.petFriendly),
      rating: 5.0,
      minTermMonths: Number(listingInput.minTermMonths || 12),
      depositMonths: 2,
      advanceMonths: 1,
      landlordName: this.state.currentUser.name || 'Verified Owner',
      landlordEmail: (this.state.currentUser.email || '').trim(),
      landlordResponse: 'Replies within 1 hour',
      image: photoUrl,
      images: photoUrl ? [photoUrl] : [],
      variant: (listingInput.type || 'apartment').toLowerCase(),
      coords: listingInput.coords || getNagaCoords(listingInput.location || 'Naga City'),
      amenities: ['24/7 Security', 'Fiber Ready', 'Digital Contract'],
      description: listingInput.description
    };

    this.state.properties = [newProp, ...this.state.properties];
    this.notify();
    this.syncListingToBackend(newProp);
    return newProp;
  }

  updateProperty(propertyId, patch) {
    this.state.properties = this.state.properties.map((p) =>
      p.id === propertyId ? { ...p, ...patch } : p
    );
    this.notify();
  }

  removeProperty(propertyId) {
    this.state.properties = this.state.properties.filter((p) => p.id !== propertyId);
    const updatedFavMap = {};
    for (const [k, list] of Object.entries(this.state.favoritesByUser || {})) {
      updatedFavMap[k] = Array.isArray(list) ? list.filter((id) => id !== propertyId) : [];
    }
    this.state.favoritesByUser = updatedFavMap;
    this.state.favorites = this.state.favorites.filter((id) => id !== propertyId);
    this.notify();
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
    const tenantEmail = (this.state.currentUser?.email || '').trim().toLowerCase();
    let existing = this.state.threads.find(
      (t) =>
        t.propertyId === property.id &&
        (!t.tenantEmail || t.tenantEmail.toLowerCase() === tenantEmail)
    );
    if (!existing) {
      existing = {
        id: `thread-${Date.now().toString().slice(-4)}`,
        participant: property.landlordName,
        roleLabel: property.verified ? 'Verified Landlord' : 'Landlord',
        tenantEmail: this.state.currentUser?.email || '',
        landlordEmail: property.landlordEmail || '',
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
    const filterType = (filters.type || 'All').toLowerCase();

    const filtered = properties.filter((p) => {
      const matchesSearch =
        !q ||
        (p.title || '').toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q);
      const matchesType =
        filterType === 'all' || (p.type || '').toLowerCase() === filterType;
      const matchesPrice = Number(p.price) <= Number(filters.maxPrice);
      const matchesVerified = !filters.verifiedOnly || Boolean(p.verified);
      const matchesPet = !filters.petFriendlyOnly || Boolean(p.petFriendly);
      return matchesSearch && matchesType && matchesPrice && matchesVerified && matchesPet;
    });

    if (filters.sortBy === 'price-asc') {
      filtered.sort((a, b) => a.price - b.price);
    } else if (filters.sortBy === 'price-desc') {
      filtered.sort((a, b) => b.price - a.price);
    } else if (filters.sortBy === 'rating') {
      filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    return filtered;
  }
}

export const store = new Store();
