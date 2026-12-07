import { useSyncExternalStore } from 'react';

export const DEFAULT_STAFF_PASSWORD = '123456';

const apiBase = () => import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8080' : '');
let auth = { session: null, notice: '', accounts: [] };
let credentials = null;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export function getStaffAuthorization() {
  return credentials ? `Basic ${credentials}` : null;
}

async function authFetch(path, { method = 'GET', body } = {}) {
  if (!credentials) return { ok: false, error: 'Your session has expired. Please sign in again.' };
  try {
    const response = await fetch(`${apiBase()}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${credentials}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return { ok: false, error: payload.error || `Backend returned HTTP ${response.status}.` };
    if (Array.isArray(payload)) return { ok: true, data: payload };
    return { ok: true, ...payload };
  } catch {
    return { ok: false, error: 'Could not reach the clinic API.' };
  }
}

export function useAuth() {
  return useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    () => auth,
    () => auth,
  );
}

export async function login(username, password) {
  const cleanUsername = String(username).trim().toLowerCase();
  if (!cleanUsername || !password) return { ok: false, error: 'Enter your username and password.' };
  try {
    const response = await fetch(`${apiBase()}/api/demo/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUsername, password }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return { ok: false, error: payload.error || 'Incorrect username or password.' };
    credentials = btoa(unescape(encodeURIComponent(`${cleanUsername}:${password}`)));
    auth = {
      session: { username: payload.username, role: payload.role, name: payload.name },
      notice: '',
      accounts: [],
    };
    emit();
    if (payload.role === 'admin') await refreshAccounts();
    return { ok: true, usedDefaultPassword: password === DEFAULT_STAFF_PASSWORD };
  } catch {
    return { ok: false, error: 'Could not reach the clinic API.' };
  }
}

export function logout(notice = '') {
  credentials = null;
  auth = { session: null, notice, accounts: [] };
  emit();
}

export async function refreshAccounts() {
  if (auth.session?.role !== 'admin') return { ok: true };
  const result = await authFetch('/api/demo/auth/accounts');
  if (!result.ok) return result;
  auth = { ...auth, accounts: result.data };
  emit();
  return { ok: true };
}

export async function createStaffAccount(name, username, role) {
  const result = await authFetch('/api/demo/auth/accounts', {
    method: 'POST',
    body: { name, username, role },
  });
  if (result.ok) await refreshAccounts();
  return result;
}

export async function resetPassword(username) {
  const result = await authFetch(`/api/demo/auth/accounts/${encodeURIComponent(username)}/reset`, { method: 'POST' });
  if (result.ok) await refreshAccounts();
  return result;
}

export async function deleteStaffAccount(username) {
  const result = await authFetch(`/api/demo/auth/accounts/${encodeURIComponent(username)}`, { method: 'DELETE' });
  if (result.ok) await refreshAccounts();
  return result;
}

export async function changePassword({ current, next, confirmation, isDefaultPrompt }) {
  return authFetch('/api/demo/auth/change-password', {
    method: 'POST',
    body: { current, next, confirmation, isDefaultPrompt },
  });
}
