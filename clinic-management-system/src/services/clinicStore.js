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
import { seedRequests, seedRecords, additionalSeedRecords } from '../data/seedData';
import { FDI_TO_LEGACY } from '../constants/dental';
import { clone, toIso, normalizeCourse, demoDateAfter } from '../utils/format';

export const STORAGE_KEY = 'clinic_demo_v2';
export const DEMO_SEED_VERSION = 1;

// ---------------------------------------------------------------- seed & migration

function freshState() {
  const records = seedRecords.map((r, i) => ({ ...r, id: `seed-${i + 1}`, studentId: '', date: toIso(r.date) }));
  for (const student of seedRequests) {
    student.history.forEach((r, i) => {
      records.push({
        ...r,
        id: `past-${student.id}-${i}`,
        studentId: student.studentId,
        name: student.name,
        course: normalizeCourse(student.course),
        year: student.year,
        date: toIso(r.date),
      });
    });
  }
  return {
    requests: clone(seedRequests).map(({ history: _history, ...r }) => r),
    queue: [],
    consultations: [],
    medicalRecords: records,
    dentalRecords: [],
    nextRecordId: 1,
    students: seedRequests.map(({ studentId, name, course, year, classification }) => ({
      studentId, name, course: normalizeCourse(course), year, classification,
    })),
    audit: [],
  };
}

function isValidState(s) {
  return (
    s && Array.isArray(s.requests) && Array.isArray(s.queue) && Array.isArray(s.consultations) &&
    Array.isArray(s.medicalRecords) && Array.isArray(s.dentalRecords) && Number.isInteger(s.nextRecordId)
  );
}

/** Adds the 50 extra demo records without duplicating ones already saved. */
function addMissingSeedRecords(data) {
  const existing = new Set(data.medicalRecords.map((r) => String(r.id)));
  seedRecords.forEach((record, index) => {
    const id = `seed-${index + 1}`;
    if (index >= 10 && !existing.has(id)) {
      data.medicalRecords.push({ ...record, id, studentId: '', date: toIso(record.date) });
    }
  });
}

/** One-time demo requests, confirmed queue items and consultation history. */
function seedConsultationSamples(data) {
  if (data.demoConsultationSeedVersion >= DEMO_SEED_VERSION) return;
  const times = ['09:00', '10:00', '11:00', '13:00', '14:00'];
  const samples = additionalSeedRecords.map((r, i) => {
    const medical = data.medicalRecords.find((x) => String(x.id) === `seed-${i + 11}`);
    return {
      ...r,
      studentId: medical?.studentId || `DEMO-${String(i + 11).padStart(3, '0')}`,
      course: normalizeCourse(r.course),
      date: toIso(r.date),
    };
  });

  // 20 pending requests (the clinician assigns the appointment slot).
  samples.slice(0, 20).forEach((r, i) => {
    const { date: _date, ...studentInfo } = r;
    data.requests.push({
      ...studentInfo,
      id: 1001 + i,
      classification: i % 2 === 0 ? 'NAS' : 'Non-NAS',
      concern: r.purpose,
      details: `Student requested a clinic consultation for ${r.purpose.toLowerCase()}.`,
      submittedAt: new Date(Date.now() - i * 15 * 60000).toISOString(),
    });
  });

  // 10 confirmed appointments in unique slots.
  samples.slice(20, 30).forEach((r, i) => {
    const date = demoDateAfter(5 + Math.floor(i / 5));
    data.queue.push({
      ...r,
      id: 2001 + i,
      classification: i % 2 === 0 ? 'NAS' : 'Non-NAS',
      concern: r.purpose,
      details: `Student is scheduled for a clinic consultation for ${r.purpose.toLowerCase()}.`,
      date,
      preferredTime: times[i % 5],
      assignedDate: date,
      assignedTime: times[i % 5],
      remarks: 'Confirmed appointment; please arrive 10 minutes early.',
    });
  });

  // 20 past consultations: 14 completed, 3 declined, 3 cancelled.
  const statuses = [...Array(14).fill('Completed'), ...Array(3).fill('Declined'), ...Array(3).fill('Cancelled')];
  const history = samples.slice(30, 50).map((r, i) => {
    const status = statuses[i];
    const remarks =
      status === 'Completed' ? 'Consultation completed; examination documented in medical records.'
        : status === 'Declined' ? 'Request declined due to scheduling availability.'
          : 'Appointment cancelled by the student.';
    return {
      ...r,
      id: `demo-history-${i + 1}`,
      classification: i % 2 === 0 ? 'NAS' : 'Non-NAS',
      concern: r.purpose,
      details: `Recorded clinic consultation for ${r.purpose.toLowerCase()}.`,
      assignedDate: r.date,
      assignedTime: times[i % 5],
      preferredTime: times[i % 5],
      status,
      remarks,
      ...(status === 'Completed' ? { recordId: `seed-${41 + i}` } : {}),
      closedAt: new Date(`${r.date}T15:00:00`).toISOString(),
    };
  }).sort((a, b) => b.assignedDate.localeCompare(a.assignedDate));
  data.consultations.unshift(...history);
  data.demoConsultationSeedVersion = DEMO_SEED_VERSION;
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
  // Older sample records had no ID; give them stable demo IDs so they stay visible.
  data.medicalRecords.forEach((r) => {
    if (!r.studentId && String(r.id).startsWith('seed-')) {
      r.studentId = 'DEMO-' + String(r.id).slice(5).padStart(3, '0');
      add(r);
    }
  });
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
  addMissingSeedRecords(data);
  seedConsultationSamples(data);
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

/** Restores the original sample data (handy while testing). */
export function resetDemoData() {
  state = prepare(freshState());
  try { persist(state); } catch { /* storage unavailable */ }
  emit();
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
