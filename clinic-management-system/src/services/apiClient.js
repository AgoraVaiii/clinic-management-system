/**
 * Shared HTTP client for the Spring Boot API.
 *
 * Staff sign-in returns an opaque bearer token. It is kept in sessionStorage (cleared when the tab
 * closes) and sent as `Authorization: Bearer <token>` on every request. Cookies are not used because
 * the frontend (vercel.app) and API (railway.app) are different sites.
 */
const SESSION_KEY = 'clinic_staff_session_v2';

export const apiBase = () => import.meta.env.VITE_API_BASE_URL || 'https://testing-production-0073eb82.up.railway.app';

/** Returns the stored { token, expiresAt, user } or null. */
export function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw);
    if (!stored?.token || !stored?.user || Date.parse(stored.expiresAt) <= Date.now()) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return stored;
  } catch {
    return null;
  }
}

export function writeStoredSession(session) {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* storage unavailable: session lives in memory only */ }
  memorySession = session;
}

export function clearStoredSession() {
  try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  memorySession = null;
}

let memorySession = typeof window === 'undefined' ? null : readStoredSession();
const currentToken = () => memorySession?.token || null;

/** The current { token, expiresAt, user }, or null when signed out. */
export const getStoredSession = () => memorySession;

let unauthorizedHandler = null;
/** Registers the callback run when the API rejects the current token with 401. */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

/**
 * Calls the API. Resolves to { ok, status, payload }; rejects only when the network request fails.
 * Pass `auth: false` for public calls (patient booking, referral lookup, login).
 */
export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = auth ? currentToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${apiBase()}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (response.status === 401 && token && token === currentToken()) unauthorizedHandler?.();
  return { ok: response.ok, status: response.status, payload };
}

export const errorMessage = (result) => result.payload?.error || `Backend returned HTTP ${result.status}.`;
export const NETWORK_ERROR = 'Could not reach the clinic API. Check that Spring Boot is running.';
