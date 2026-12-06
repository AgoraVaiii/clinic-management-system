/**
 * Staff accounts and login session (prototype only).
 *
 * Accounts are stored in localStorage with plain-text passwords. This is NOT secure
 * authentication; a real deployment must authenticate on the server (e.g. Spring Security)
 * and store hashed passwords. Do not use real credentials.
 *
 * The session lives in memory only, so reloading the page requires a new login (same as the
 * original HTML).
 */
import { useSyncExternalStore } from 'react';

export const STAFF_KEY = 'clinic_staff_accounts_v1';
export const DEFAULT_STAFF_PASSWORD = '123456';
const DOCTOR_LOGIN_MIGRATION_KEY = 'clinic_doctor_login_reset_v1';
const DENTIST_LOGIN_MIGRATION_KEY = 'clinic_dentist_login_reset_v1';

const initialStaff = () => [
  { username: 'admin', name: 'Administrator', role: 'admin', password: DEFAULT_STAFF_PASSWORD },
  { username: 'clinician', name: 'Demo Clinician', role: 'clinician', password: DEFAULT_STAFF_PASSWORD },
  { username: 'doctor', name: 'Doctor', role: 'doctor', password: DEFAULT_STAFF_PASSWORD },
  { username: 'dentist', name: 'Dentist', role: 'dentist', password: DEFAULT_STAFF_PASSWORD },
];

function readAccounts() {
  const raw = localStorage.getItem(STAFF_KEY);
  const data = raw === null ? initialStaff() : JSON.parse(raw);
  if (!Array.isArray(data)) throw Error('Invalid account store');
  if (localStorage.getItem(DOCTOR_LOGIN_MIGRATION_KEY) !== 'done') {
    const doctor = data.find((account) => account.username === 'doctor');
    if (doctor) Object.assign(doctor, { name: 'Doctor', role: 'doctor', password: DEFAULT_STAFF_PASSWORD });
    else data.push({ username: 'doctor', name: 'Doctor', role: 'doctor', password: DEFAULT_STAFF_PASSWORD });
    localStorage.setItem(DOCTOR_LOGIN_MIGRATION_KEY, 'done');
  }
  if (localStorage.getItem(DENTIST_LOGIN_MIGRATION_KEY) !== 'done') {
    const dentist = data.find((account) => account.username === 'dentist');
    if (dentist) Object.assign(dentist, { name: 'Dentist', role: 'dentist', password: DEFAULT_STAFF_PASSWORD });
    else data.push({ username: 'dentist', name: 'Dentist', role: 'dentist', password: DEFAULT_STAFF_PASSWORD });
    localStorage.setItem(DENTIST_LOGIN_MIGRATION_KEY, 'done');
  }
  localStorage.setItem(STAFF_KEY, JSON.stringify(data));
  return data;
}

function saveAccounts(accounts) {
  localStorage.setItem(STAFF_KEY, JSON.stringify(accounts));
  auth = { ...auth, accounts };
  emit();
}

// auth = { session: {username, role, name} | null, notice: string, accounts: [] }
let auth = { session: null, notice: '', accounts: [] };
try { auth.accounts = readAccounts(); } catch { auth.notice = 'Account storage is unavailable.'; }

const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const getAuth = () => auth;

/** React hook: { session, notice, accounts } */
export function useAuth() {
  return useSyncExternalStore(subscribe, getAuth, getAuth);
}

/** Returns { ok, usedDefaultPassword } or { ok: false, error }. */
export function login(username, password) {
  try {
    const name = String(username).trim().toLowerCase();
    const account = readAccounts().find((a) => a.username === name && a.password === password);
    if (!account) return { ok: false, error: 'Incorrect username or password.' };
    auth = { ...auth, accounts: readAccounts(), notice: '', session: { username: account.username, role: account.role, name: account.name } };
    emit();
    return { ok: true, usedDefaultPassword: password === DEFAULT_STAFF_PASSWORD, username: account.username };
  } catch {
    return { ok: false, error: 'Account storage is unavailable. Enable browser storage and try again.' };
  }
}

export function logout(notice = '') {
  auth = { ...auth, session: null, notice };
  emit();
}

const isAdmin = () => auth.session?.role === 'admin';

export function createStaffAccount(name, username, role) {
  if (!isAdmin()) return { ok: false, error: 'Only administrators can create accounts.' };
  const cleanName = String(name).trim();
  const cleanUser = String(username).trim().toLowerCase();
  try {
    const accounts = readAccounts();
    if (!cleanName || !/^[a-z0-9_.-]{3,40}$/.test(cleanUser)) return { ok: false, error: 'Enter a valid name and username.' };
    if (!['clinician', 'dentist', 'doctor'].includes(role)) return { ok: false, error: 'Select a valid staff role.' };
    if (accounts.some((a) => a.username === cleanUser)) return { ok: false, error: 'This username is already in use.' };
    saveAccounts([...accounts, { name: cleanName, username: cleanUser, role, password: DEFAULT_STAFF_PASSWORD }]);
    return { ok: true, message: `${role[0].toUpperCase()}${role.slice(1)} account created: ${cleanUser} / ${DEFAULT_STAFF_PASSWORD}` };
  } catch {
    return { ok: false, error: 'Unable to save account. Check browser storage.' };
  }
}

export function resetPassword(username) {
  if (!isAdmin()) return { ok: false, error: 'Only administrators can reset passwords.' };
  try {
    const accounts = readAccounts();
    const account = accounts.find((x) => x.username === username);
    if (!account) return { ok: false, error: 'Account not found.' };
    account.password = DEFAULT_STAFF_PASSWORD;
    saveAccounts(accounts);
    if (auth.session?.username === username) {
      logout(`Your password was reset. Sign in again using ${DEFAULT_STAFF_PASSWORD}.`);
      return { ok: true, loggedOut: true };
    }
    return { ok: true, message: `Password reset for ${username}. Temporary password: ${DEFAULT_STAFF_PASSWORD}.` };
  } catch {
    return { ok: false, error: 'Unable to reset password. Check browser storage.' };
  }
}

export function deleteStaffAccount(username) {
  if (!isAdmin()) return { ok: false, error: 'Only administrators can delete staff accounts.' };
  if (auth.session.username === username) return { ok: false, error: 'You cannot delete the account you are currently signed in with.' };
  try {
    const accounts = readAccounts();
    const account = accounts.find((item) => item.username === username);
    if (!account) return { ok: false, error: 'Account not found.' };
    if (account.role === 'admin' && accounts.filter((item) => item.role === 'admin').length <= 1)
      return { ok: false, error: 'The last administrator account cannot be deleted.' };
    saveAccounts(accounts.filter((item) => item.username !== username));
    return { ok: true, message: `Staff account ${username} was deleted.` };
  } catch {
    return { ok: false, error: 'Unable to delete account. Check browser storage.' };
  }
}

/** `isDefaultPrompt` = the forced "change your default password" flow (no current password asked). */
export function changePassword({ current, next, confirmation, isDefaultPrompt }) {
  if (!auth.session) return { ok: false, error: 'You are not signed in.' };
  try {
    const accounts = readAccounts();
    const account = accounts.find((x) => x.username === auth.session.username);
    if (!account) throw Error('Account unavailable');
    if ((isDefaultPrompt && account.password !== DEFAULT_STAFF_PASSWORD) || (!isDefaultPrompt && account.password !== current))
      return { ok: false, error: 'Current password is incorrect or has changed.' };
    if (next.length < 8 || next === DEFAULT_STAFF_PASSWORD || next === account.password)
      return { ok: false, error: 'Choose a different password of at least 8 characters.' };
    if (next !== confirmation) return { ok: false, error: 'Passwords do not match.' };
    account.password = next;
    saveAccounts(accounts);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to save password. Check browser storage.' };
  }
}

// If another tab changes the accounts while signed in, sign out (same as the original).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STAFF_KEY) return;
    try { auth = { ...auth, accounts: readAccounts() }; } catch { /* ignore */ }
    if (auth.session) logout('Staff accounts changed. Please sign in again.');
    else emit();
  });
}
