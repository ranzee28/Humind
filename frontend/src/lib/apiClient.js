/**
 * HTTP Client terpusat untuk REST API Humind (/api/v1).
 * - Menyisipkan header Authorization: Bearer <access_token> secara otomatis
 * - Auto-refresh token pada 401 menggunakan /auth/refresh (deduplikasi request paralel)
 * - Unwrap envelope respons standar backend: { success, message, data, meta }
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

const TOKENS_KEY = 'humind_auth_tokens_v1';
export const AUTH_EXPIRED_EVENT = 'humind:auth-expired';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null, payload = null } = {}) {
    super(message || 'Terjadi kendala saat menghubungi server Humind.');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.payload = payload;
  }
}

export function getAuthTokens() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TOKENS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.access_token ? parsed : null;
  } catch {
    return null;
  }
}

export function setAuthTokens(session) {
  if (typeof window === 'undefined') return;
  try {
    if (!session?.access_token) {
      window.localStorage.removeItem(TOKENS_KEY);
      return;
    }
    window.localStorage.setItem(
      TOKENS_KEY,
      JSON.stringify({
        access_token: session.access_token,
        refresh_token: session.refresh_token || null,
        expires_at: session.expires_at || null,
        expires_in: session.expires_in || null,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthTokens() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOKENS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function hasAuthToken() {
  return Boolean(getAuthTokens()?.access_token);
}

function buildUrl(path, query) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${cleanPath}`);
  if (query && typeof query === 'object') {
    Object.entries(query).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val));
      }
    });
  }
  return url.toString();
}

let inFlightRefresh = null;

async function refreshAccessToken() {
  const tokens = getAuthTokens();
  if (!tokens?.refresh_token) return null;

  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    try {
      const response = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refresh_token: tokens.refresh_token }),
      });

      const payload = await response.json().catch(() => null);
      const nextSession = payload?.data?.session || payload?.data;
      if (!response.ok || !nextSession?.access_token) {
        clearAuthTokens();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
        }
        return null;
      }

      setAuthTokens(nextSession);
      return nextSession.access_token;
    } catch {
      return null;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

function extractErrorMessage(payload, status) {
  if (payload?.errors && Array.isArray(payload.errors) && payload.errors.length > 0) {
    const first = payload.errors[0];
    if (typeof first === 'string') return first;
    if (first?.message) return first.message;
  }
  if (payload?.message) return payload.message;
  if (status === 401) return 'Sesi login telah berakhir. Silakan masuk kembali.';
  if (status === 403) return 'Anda tidak memiliki izin untuk melakukan tindakan ini.';
  if (status === 404) return 'Data yang diminta tidak ditemukan.';
  if (status >= 500) return 'Terjadi kendala pada server Humind. Silakan coba beberapa saat lagi.';
  return 'Permintaan tidak dapat diproses. Silakan coba lagi.';
}

export async function apiRequest(
  path,
  { method = 'GET', body, query, auth = true, skipRefresh = false, headers: extraHeaders = {} } = {}
) {
  const url = buildUrl(path, query);
  const headers = {
    Accept: 'application/json',
    ...extraHeaders,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const tokens = getAuthTokens();
    if (tokens?.access_token) {
      headers.Authorization = `Bearer ${tokens.access_token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Tidak dapat terhubung ke server Humind. Pastikan server backend aktif di http://localhost:5000.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  if (response.status === 401 && auth && !skipRefresh && getAuthTokens()?.refresh_token) {
    const newAccessToken = await refreshAccessToken();
    if (newAccessToken) {
      return apiRequest(path, {
        method,
        body,
        query,
        auth,
        skipRefresh: true,
        headers: extraHeaders,
      });
    }
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(extractErrorMessage(payload, response.status), {
      status: response.status,
      code: payload?.code || 'HTTP_ERROR',
      details: payload?.errors || payload?.details || null,
      payload,
    });
  }

  return payload;
}

export const api = {
  get: (path, options = {}) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => apiRequest(path, { ...options, method: 'DELETE' }),
};
