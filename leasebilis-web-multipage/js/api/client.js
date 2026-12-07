// Point directly to your live Render backend (HTTPS required for Vercel)
export const API_BASE_URL = 'https://se-backend-project.onrender.com';

const TOKEN_KEY = 'leasebilis_auth_token';

export const authToken = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
  },
  clear: () => localStorage.removeItem(TOKEN_KEY)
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
    if (response.status === 401) {
      authToken.clear();
    }
    const errMsg = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message || `Request failed (${response.status})`;
    throw new Error(errMsg);
  }

  return data;
}