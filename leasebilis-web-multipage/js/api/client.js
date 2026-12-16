// Point directly to your live Render backend (HTTPS required for Vercel)
// Point directly to your live Render backend (HTTPS required for Vercel)
export const API_BASE_URL = 'https://se-backend-project.onrender.com';

const SHARED_TOKEN_KEY = 'leasebilis_auth_token';
const TAB_TOKEN_KEY = 'leasebilis_tab_token_v1';

export const authToken = {
  get: () => {
    try {
      const tabToken = sessionStorage.getItem(TAB_TOKEN_KEY);
      if (tabToken !== null) return tabToken || null;
      const sharedToken = localStorage.getItem(SHARED_TOKEN_KEY);
      if (sharedToken) {
        sessionStorage.setItem(TAB_TOKEN_KEY, sharedToken);
        return sharedToken;
      }
    } catch {
      // Fallback if storage is restricted
    }
    return null;
  },
  set: (token) => {
    if (!token) return;
    try {
      sessionStorage.setItem(TAB_TOKEN_KEY, token);
      localStorage.setItem(SHARED_TOKEN_KEY, token);
    } catch {
      // Ignore storage errors
    }
  },
  clear: () => {
    try {
      sessionStorage.setItem(TAB_TOKEN_KEY, '');
      localStorage.removeItem(SHARED_TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
  }
};

export async function apiRequest(endpoint, options = {}) {
  const token = authToken.get();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    body: isFormData || !options.body ? options.body : JSON.stringify(options.body)
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && token) {
      authToken.clear();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('leasebilis:session-expired'));
      }
    }
    const errMsg = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message || `Request failed (${response.status})`;
    throw new Error(errMsg);
  }

  return data;
}