/**
 * Staff accounts and sign-in session, backed by the Spring Boot API (/api/staff/**).
 *
 * Accounts live in the server database. The browser only keeps the bearer token and the signed-in
 * user's public details in sessionStorage (see apiClient.js). Passwords are never stored here.
 * Every action returns a Promise of { ok: true, ... } or { ok: false, error }.
 */
import { useSyncExternalStore } from 'react';
import {
  apiRequest, clearStoredSession, errorMessage, getStoredSession, NETWORK_ERROR, onUnauthorized, writeStoredSession,
} from './apiClient';
import { resetClinicState } from './clinicStore';
import { withLoading } from './loadingStore';

export const SESSION_EXPIRED_NOTICE = 'Your session expired. Please sign in again.';
/** Shown in the admin UI. The server sets this password on new and reset accounts. */
export const DEFAULT_STAFF_PASSWORD = '123456789';

// ---------------------------------------------------------------- role mapping (the only place)

/** Backend roles are uppercase (ADMIN); the frontend uses lowercase (admin). */
export const fromApiRole = (role) => String(role || '').toLowerCase();
export const toApiRole = (role) => String(role || '').toUpperCase();

const toSession = (user) => ({
  username: user.username,
  name: user.displayName,
  role: fromApiRole(user.role),
  mustChangePassword: Boolean(user.mustChangePassword),
});

const toAccount = (account) => ({
  username: account.username,
  name: account.displayName,
  role: fromApiRole(account.role),
  active: account.active,
  mustChangePassword: account.mustChangePassword,
  createdAt: account.createdAt,
});

// ---------------------------------------------------------------- store

// auth = { session: {username, name, role, mustChangePassword} | null, notice: string, accounts: [] }
const restored = getStoredSession();
let auth = { session: restored ? toSession(restored.user) : null, notice: '', accounts: [] };

const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const getAuth = () => auth;
const setAuth = (patch) => { auth = { ...auth, ...patch }; emit(); };

/** React hook: { session, notice, accounts } */
export function useAuth() {
  return useSyncExternalStore(subscribe, getAuth, getAuth);
}

function endSession(notice) {
  clearStoredSession();
  resetClinicState();
  setAuth({ session: null, accounts: [], notice });
}

// Any API call rejected with 401 while signed in ends the session.
onUnauthorized(() => { if (auth.session) endSession(SESSION_EXPIRED_NOTICE); });

function saveSession(token, expiresAt, user) {
  writeStoredSession({ token, expiresAt, user });
  setAuth({ session: toSession(user), notice: '' });
}

async function call(path, options) {
  try {
    return await apiRequest(path, options);
  } catch {
    return { ok: false, status: 0, payload: { error: NETWORK_ERROR } };
  }
}

const fail = (result) => ({ ok: false, error: errorMessage(result) });

// ---------------------------------------------------------------- sign-in

/** Returns { ok: true, mustChangePassword } or { ok: false, error }. */
export function login(username, password) {
  return withLoading('Signing in...', async () => {
    const result = await call('/api/staff/auth/login', {
      method: 'POST', auth: false, body: { username: String(username).trim(), password },
    });
    if (!result.ok) return fail(result);
    const { token, expiresAt, user } = result.payload;
    saveSession(token, expiresAt, user);
    return { ok: true, mustChangePassword: Boolean(user.mustChangePassword) };
  });
}

/** Signs out locally at once and revokes the token on the server. */
export async function logout(notice = '') {
  const signedIn = Boolean(auth.session);
  const request = signedIn ? call('/api/staff/auth/logout', { method: 'POST' }) : null;
  endSession(notice);
  if (request) await request;
  return { ok: true };
}

/** Confirms a session restored from sessionStorage is still valid. */
export async function verifySession() {
  if (!auth.session || auth.session.mustChangePassword) return { ok: Boolean(auth.session) };
  const result = await call('/api/staff/auth/me');
  return result.ok ? { ok: true } : fail(result);
}

export function changePassword({ current, next, confirmation }) {
  if (!auth.session) return Promise.resolve({ ok: false, error: 'You are not signed in.' });
  if (next.length < 8) return Promise.resolve({ ok: false, error: 'Use at least 8 characters.' });
  if (next !== confirmation) return Promise.resolve({ ok: false, error: 'Passwords do not match.' });
  if (next === current) return Promise.resolve({ ok: false, error: 'Choose a password that is different from your current password.' });
  return withLoading('Saving password...', async () => {
    const result = await call('/api/staff/auth/change-password', {
      method: 'POST', body: { currentPassword: current, newPassword: next },
    });
    if (!result.ok) return fail(result);
    const stored = getStoredSession();
    if (stored) saveSession(stored.token, stored.expiresAt, result.payload.user);
    return { ok: true };
  });
}

// ---------------------------------------------------------------- administrator actions

/** Loads the staff account list into `accounts`. Admin only. */
export async function refreshAccounts() {
  if (auth.session?.role !== 'admin' || auth.session.mustChangePassword) return { ok: false, error: 'Only administrators can view accounts.' };
  const result = await call('/api/staff/accounts');
  if (!result.ok) return fail(result);
  setAuth({ accounts: result.payload.map(toAccount) });
  return { ok: true };
}

/** Returns { ok, message, username, defaultPassword }. New accounts get the default password. */
export function createStaffAccount(name, username, role) {
  const cleanName = String(name).trim();
  const cleanUser = String(username).trim().toLowerCase();
  if (!cleanName || !/^[a-z0-9_.-]{3,40}$/.test(cleanUser)) return Promise.resolve({ ok: false, error: 'Enter a valid name and username.' });
  if (!['clinician', 'dentist', 'doctor'].includes(role)) return Promise.resolve({ ok: false, error: 'Select a valid staff role.' });
  return withLoading('Creating account...', async () => {
    const result = await call('/api/staff/accounts', {
      method: 'POST', body: { displayName: cleanName, username: cleanUser, role: toApiRole(role) },
    });
    if (!result.ok) return fail(result);
    await refreshAccounts();
    const account = toAccount(result.payload.account);
    return {
      ok: true,
      username: account.username,
      defaultPassword: result.payload.defaultPassword,
      message: `${account.role[0].toUpperCase()}${account.role.slice(1)} account created: ${account.username} / ${result.payload.defaultPassword}`,
    };
  });
}

/** Resets to the default password. Returns { ok, message, username, defaultPassword }. */
export function resetPassword(username) {
  return withLoading('Resetting password...', async () => {
    const result = await call(`/api/staff/accounts/${encodeURIComponent(username)}/reset-password`, { method: 'POST' });
    if (!result.ok) return fail(result);
    await refreshAccounts();
    return {
      ok: true,
      username,
      defaultPassword: result.payload.defaultPassword,
      message: `Password reset for ${username}. Default password: ${result.payload.defaultPassword}. Their open sessions were signed out.`,
    };
  });
}

/** Deactivates the account on the server (history is kept). */
export function deleteStaffAccount(username) {
  if (auth.session?.username === username)
    return Promise.resolve({ ok: false, error: 'You cannot deactivate the account you are currently signed in with.' });
  return withLoading('Deactivating account...', async () => {
    const result = await call(`/api/staff/accounts/${encodeURIComponent(username)}`, { method: 'DELETE' });
    if (!result.ok) return fail(result);
    await refreshAccounts();
    return { ok: true, message: `Staff account ${username} was deactivated.` };
  });
}
