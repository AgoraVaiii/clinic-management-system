/**
 * Clinic data store (demo / prototype).
 *
 * Holds every request, appointment, consultation, medical record and student in ONE
 * object that is saved to localStorage. Both /patient and /clinic use this store, so a
 * booking made on the patient side shows up in the clinician's Request list.
 *
 * When you move to a real backend (e.g. Spring Boot + a database), replace this file and
 * clinicService.js with API calls. Components only use `useClinicState()` and the
 * functions in clinicService.js, so they will not need large changes.
 *
 * localStorage is NOT secure medical-record storage. Use fictional data only.
 */
import { useSyncExternalStore } from 'react';
import { FDI_TO_LEGACY } from '../constants/dental';
import { clone, normalizeCourse } from '../utils/format';
import { apiRequest, errorMessage } from './apiClient';

export const STORAGE_KEY = 'clinic_demo_v2';

// ---------------------------------------------------------------- migration

function freshState() {
  return {
    requests: [],
    queue: [],
    consultations: [],
    medicalRecords: [],
    dentalRecords: [],
    nextRecordId: 1,
    students: [],
    audit: [],
  };
}

function isValidState(s) {
  return (
    s && Array.isArray(s.requests) && Array.isArray(s.queue) && Array.isArray(s.consultations) &&
    Array.isArray(s.medicalRecords) && Array.isArray(s.dentalRecords) && Number.isInteger(s.nextRecordId)
  );
}

const SEEDED_STUDENT_IDS = new Set(['23-0012-501', '24-0045-102', '25-0023-103']);
const REQUESTED_REMOVAL_VERSION = 1;
const REQUESTED_REMOVAL_IDS = new Set([
  'GST-CLN-989FVH6MPMKG6FR2',
  '11-1111-111',
  'FAC-1239',
  'GST-CLN-K7NTZ4L99WQ39YNN',
  '22-1312-451',
  '22-1321-451',
  '22-2222-222',
]);

function isSeededDemoEntry(entry) {
  const id = String(entry.id ?? '');
  const studentId = String(entry.studentId ?? '');
  const numericId = Number(id);
  return (
    SEEDED_STUDENT_IDS.has(studentId) ||
    /^DEMO-\d+$/i.test(studentId) ||
    /^(?:seed-\d+|past-\d+-\d+|demo-history-\d+)$/i.test(id) ||
    (Number.isInteger(numericId) &&
      (numericId >= 1 && numericId <= 3 || numericId >= 1001 && numericId <= 1020 || numericId >= 2001 && numericId <= 2010))
  );
}

function removeSeededDemoData(data) {
  for (const list of ['requests', 'queue', 'consultations', 'medicalRecords', 'dentalRecords', 'students']) {
    data[list] = data[list].filter((entry) => !isSeededDemoEntry(entry));
  }
  if (Array.isArray(data.audit)) {
    data.audit = data.audit.filter((entry) => {
      const info = String(entry.info || '');
      return !(
        [...SEEDED_STUDENT_IDS].some((studentId) => info.includes(studentId)) ||
        /DEMO-\d+|seed-\d+|past-\d+-\d+|demo-history-\d+/i.test(info)
      );
    });
  }
}

function removeRequestedRecords(data) {
  if (data.requestedRemovalVersion >= REQUESTED_REMOVAL_VERSION) return;
  const isRequestedRecord = (entry) => {
    const name = String(entry.name || '').trim().toLowerCase();
    return (
      REQUESTED_REMOVAL_IDS.has(String(entry.studentId || '')) ||
      REQUESTED_REMOVAL_IDS.has(String(entry.externalRequestId || '')) ||
      name === 'nico angello l. cabanes' ||
      name === 'ron ruiz'
    );
  };
  for (const list of ['requests', 'queue', 'consultations', 'medicalRecords', 'dentalRecords', 'students']) {
    data[list] = data[list].filter((entry) => !isRequestedRecord(entry));
  }
  if (Array.isArray(data.audit)) {
    data.audit = data.audit.filter((entry) => {
      const info = String(entry.info || '').toLowerCase();
      return !(
        [...REQUESTED_REMOVAL_IDS].some((id) => info.includes(id.toLowerCase())) ||
        info.includes('nico angello l. cabanes') ||
        info.includes('ron ruiz')
      );
    });
  }
  data.requestedRemovalVersion = REQUESTED_REMOVAL_VERSION;
}

/** Rebuilds the student directory from every list that carries a student ID. */
export function rebuildStudentDirectory(data) {
  const directory = new Map();
  const add = (s) => {
    const id = String(s.studentId || '').trim();
    if (!id || directory.has(id)) return;
    directory.set(id, {
      studentId: id,
      name: s.name || '',
      course: normalizeCourse(s.course || ''),
      year: s.year || '',
      classification: s.classification || '',
      ...(s.profile ? { profile: s.profile } : {}),
    });
  };
  data.students.forEach(add);
  [...data.requests, ...data.queue, ...data.consultations, ...data.medicalRecords].forEach(add);
  data.students = Array.from(directory.values());
}

export function addAudit(data, action, info) {
  if (!Array.isArray(data.audit)) data.audit = [];
  data.audit.unshift({ action, info, at: new Date().toISOString() });
  if (data.audit.length > 250) data.audit.length = 250;
}

function prepare(data) {
  if (!Array.isArray(data.students)) data.students = [];
  if (!Array.isArray(data.dentalRecords)) data.dentalRecords = [];
  removeSeededDemoData(data);
  removeRequestedRecords(data);
  data.dentalRecords.forEach((record) => {
    if (record.numberingSystem === 'Chart 1–32') return;
    if (record.numberingSystem === 'FDI') {
      if (Array.isArray(record.odontogram)) {
        record.odontogram = record.odontogram.map((number) => FDI_TO_LEGACY[number] || number);
      }
      if (Array.isArray(record.teeth)) {
        record.teeth = record.teeth.map((tooth) => ({
          ...tooth,
          number: FDI_TO_LEGACY[tooth.number] || tooth.number,
        }));
      }
    }
    record.numberingSystem = 'Chart 1–32';
  });
  data.requests.forEach((request, index) => {
    if (!request.submittedAt)
      request.submittedAt = new Date(Date.now() - (data.requests.length - index) * 60000).toISOString();
  });
  rebuildStudentDirectory(data);
  return data;
}

function persist(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function load() {
  let data;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    data = isValidState(saved) ? saved : freshState();
  } catch (err) {
    console.warn('Demo storage unavailable:', err);
    data = freshState();
  }
  prepare(data);
  try { persist(data); } catch (err) { console.warn('Could not persist demo data:', err); }
  return data;
}

// ---------------------------------------------------------------- store API

let state = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

export const getState = () => state;

// Counts started refreshes so a slow, older response cannot overwrite newer data.
let refreshSequence = 0;

/**
 * Replaces the in-memory UI model with a read model loaded from Spring Boot.
 * Staff only: GET /api/demo/state needs a signed-in staff token. Patient pages must not call this.
 */
export async function refreshClinicState() {
  const sequence = ++refreshSequence;
  try {
    const result = await apiRequest('/api/demo/state');
    if (!result.ok) return { ok: false, error: errorMessage(result) };
    if (sequence !== refreshSequence) return { ok: true };
    state = prepare({ ...freshState(), ...result.payload });
    emit();
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not reach the clinic API. The local screen data was not refreshed.' };
  }
}

/** Drops clinic data from memory, e.g. when staff sign out. */
export function resetClinicState() {
  refreshSequence += 1;
  state = prepare(freshState());
  emit();
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** React hook: re-renders the component whenever clinic data changes. */
export function useClinicState() {
  return useSyncExternalStore(subscribe, getState, getState);
}

/**
 * Runs `change` on a copy of the data and saves it. If `change` throws or saving fails,
 * nothing is changed. This is a single-browser demo transaction, NOT a database transaction.
 * Returns { ok: true } or { ok: false, error }.
 */
export function commitChange(change) {
  const candidate = clone(state);
  let result;
  try {
    result = change(candidate);
  } catch (err) {
    return { ok: false, error: err.message || 'Operation rejected.' };
  }
  try {
    persist(candidate);
  } catch (err) {
    console.warn('Demo commit failed:', err);
    return { ok: false, error: 'Could not save changes in this browser. Nothing was changed.' };
  }
  state = candidate;
  emit();
  return { ok: true, result };
}

// Keep several open tabs (e.g. /patient and /clinic) in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      const next = JSON.parse(e.newValue);
      if (isValidState(next)) { state = next; emit(); }
    } catch { /* ignore malformed data */ }
  });
}
