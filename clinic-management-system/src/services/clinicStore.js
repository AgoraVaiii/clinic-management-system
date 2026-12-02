/**
 * Shared clinic state. Local development uses browser storage; when VITE_API_BASE_URL
 * is set, state loads from and saves to the Spring Boot API backed by Supabase.
 */
import { useSyncExternalStore } from 'react';
import { clone, normalizeCourse } from '../utils/format';

export const STORAGE_KEY = 'clinic_demo_v2';
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
export const BACKEND_ENABLED = Boolean(API_BASE_URL);

function freshState() {
  return { requests: [], queue: [], consultations: [], medicalRecords: [], nextRecordId: 1, students: [], audit: [] };
}
function isValidState(s) {
  return s && Array.isArray(s.requests) && Array.isArray(s.queue) &&
    Array.isArray(s.consultations) && Array.isArray(s.medicalRecords) &&
    Number.isInteger(s.nextRecordId);
}
function removeLegacyDemoRows(data) {
  const isSeedId = (id) => /^(seed-|past-|demo-history-)/i.test(String(id));
  data.medicalRecords = data.medicalRecords.filter((row) => !isSeedId(row.id));
  data.requests = data.requests.filter((row) => {
    const id = Number(row.id);
    return !([1, 2, 3].includes(id) || (id >= 1001 && id <= 1020) ||
      String(row.externalRequestId || '').startsWith('DEMO-'));
  });
  data.queue = data.queue.filter((row) => {
    const id = Number(row.id);
    return !(id >= 2001 && id <= 2010) && !String(row.externalRequestId || '').startsWith('DEMO-');
  });
  data.consultations = data.consultations.filter((row) =>
    !isSeedId(row.id) && !String(row.externalRequestId || '').startsWith('DEMO-'));
  data.students = data.students.filter((row) =>
    !/^DEMO-\d+$/i.test(String(row.studentId || '')) &&
    !['2023-00125', '2024-00451', '2025-00231'].includes(String(row.studentId || '')));
  return data;
}
export function rebuildStudentDirectory(data) {
  const directory = new Map((data.students || []).map((student) => [String(student.studentId), student]));
  const add = (row) => {
    const id = String(row.studentId || '').trim();
    if (!id) return;
    const existing = directory.get(id);
    directory.set(id, {
      ...existing, studentId: id, name: row.name || existing?.name || '',
      course: normalizeCourse(row.course || existing?.course || ''),
      year: row.year || existing?.year || '',
      classification: row.classification || existing?.classification || '',
      ...(row.profile || existing?.profile ? { profile: row.profile || existing.profile } : {}),
    });
  };
  [...data.requests, ...data.queue, ...data.consultations, ...data.medicalRecords].forEach(add);
  data.students = Array.from(directory.values());
}
function prepare(value) {
  const data = removeLegacyDemoRows({ ...freshState(), ...(value || {}) });
  data.requests ||= [];
  data.queue ||= [];
  data.consultations ||= [];
  data.medicalRecords ||= [];
  data.students ||= [];
  data.audit ||= [];
  rebuildStudentDirectory(data);
  return data;
}

let state = freshState();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
let backendError = '';
let writeQueue = Promise.resolve();

export const getState = () => state;

export function addAudit(data, action, info) {
  data.audit.unshift({ action, info, at: new Date().toISOString() });
  if (data.audit.length > 250) data.audit.length = 250;
}
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function useClinicState() {
  return useSyncExternalStore(subscribe, getState, getState);
}
function apiUrl(path) {
  return API_BASE_URL + path;
}
async function saveState(data) {
  if (!BACKEND_ENABLED) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return;
  }
  const response = await fetch(apiUrl('/api/state'), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Spring API save failed (' + response.status + ').');
}

const ready = (async () => {
  if (BACKEND_ENABLED) {
    try {
      const response = await fetch(apiUrl('/api/state'));
      if (!response.ok) throw new Error('Spring API load failed (' + response.status + ').');
      state = prepare(await response.json());
      backendError = '';
      emit();
    } catch (error) {
      backendError = error.message || 'Could not connect to Spring Boot.';
      console.error(backendError);
    }
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    state = prepare(isValidState(saved) ? saved : freshState());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Local demo storage unavailable:', error);
    state = freshState();
  }
  emit();
})();

export function getBackendError() {
  return backendError;
}
export function commitChange(change) {
  const operation = writeQueue.then(async () => {
    await ready;
    if (BACKEND_ENABLED && backendError) return { ok: false, error: backendError };
    const candidate = clone(state);
    let result;
    try {
      result = change(candidate);
      await saveState(candidate);
    } catch (error) {
      return { ok: false, error: error.message || 'Could not save clinic data.' };
    }
    state = candidate;
    emit();
    return { ok: true, result };
  });
  writeQueue = operation.catch(() => {});
  return operation;
}
export async function seedTestRecords() {
  await ready;
  if (!BACKEND_ENABLED) return { ok: false, error: 'Connect the Spring Boot API first.' };
  if (backendError) return { ok: false, error: backendError };
  try {
    const response = await fetch(apiUrl('/api/demo/seed-records?count=1000'), { method: 'POST' });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || 'Could not generate records (' + response.status + ').');
    state = prepare(payload);
    backendError = '';
    emit();
    return { ok: true, count: state.medicalRecords.filter((row) => row.testData).length };
  } catch (error) {
    backendError = error.message || 'Could not generate test records.';
    return { ok: false, error: backendError };
  }
}
export function resetDemoData() {
  return commitChange((data) => Object.assign(data, freshState()));
}