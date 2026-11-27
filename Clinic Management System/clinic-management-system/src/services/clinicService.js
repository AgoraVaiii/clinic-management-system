/**
 * Clinic actions. Every function returns a Promise of { ok: true, ... } or { ok: false, error }.
 *
 * They are async on purpose: when you connect a backend, replace each body with a
 * fetch() call (e.g. POST /api/requests/{id}/confirm) and the components keep working.
 */
import { commitChange, getState, addAudit, rebuildStudentDirectory } from './clinicStore';
import { normalizeCourse, todayIso } from '../utils/format';
import { validDateTime, formatRecordVitals, validateRecordInput } from '../utils/validation';

const fail = (error) => ({ ok: false, error });
const slotTaken = (data, date, time, exceptId = null) =>
  data.queue.some((s) => s.id !== exceptId && s.assignedDate === date && s.assignedTime === time);

// ---------------------------------------------------------------- queries (read-only)

export function getStudentRecords(state, studentId) {
  return state.medicalRecords
    .filter((r) => r.studentId && r.studentId === studentId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function findDashboardItem(state, selection) {
  if (!selection) return null;
  const list = selection.type === 'request' ? state.requests : state.queue;
  return list.find((s) => s.id === selection.id) || null;
}

// ---------------------------------------------------------------- requests & queue

export async function confirmRequest(id, { date, time, remarks }) {
  if (!validDateTime(date, time)) return fail('Please assign a valid consultation date and time before confirming.');
  if (date < todayIso()) return fail('The consultation date must be today or a future date.');
  return commitChange((data) => {
    const i = data.requests.findIndex((s) => s.id === id);
    if (i < 0) throw Error('Request not found.');
    const s = data.requests[i];
    if (slotTaken(data, date, time))
      throw Error('Appointment unavailable: this date and time is already reserved. Please choose another slot.');
    if (data.queue.some((x) => String(x.studentId).toLowerCase() === String(s.studentId).toLowerCase()))
      throw Error('This student already has a confirmed appointment.');
    const { date: _d, preferredTime: _t, ...confirmed } = data.requests.splice(i, 1)[0];
    data.queue.push({ ...confirmed, assignedDate: date, assignedTime: time, remarks: remarks || 'Confirmed by clinic staff.' });
    addAudit(data, 'CONFIRMED', `${s.studentId} ${date} ${time}`);
  });
}

export async function declineRequest(id, reason) {
  if (!String(reason || '').trim()) return fail('A decline reason is required.');
  return commitChange((data) => {
    const i = data.requests.findIndex((s) => s.id === id);
    if (i < 0) throw Error('Request not found.');
    const student = data.requests.splice(i, 1)[0];
    data.consultations.unshift({ ...student, status: 'Declined', remarks: reason.trim(), closedAt: new Date().toISOString() });
    addAudit(data, 'DECLINED', student.studentId);
  });
}

export async function saveSchedule(id, { date, time, remarks }) {
  if (!validDateTime(date, time)) return fail('Please enter a valid consultation date and time.');
  return commitChange((data) => {
    const student = data.queue.find((x) => x.id === id);
    if (!student) throw Error('Appointment no longer exists.');
    if (slotTaken(data, date, time, id)) throw Error('Scheduling conflict: this slot is already reserved.');
    Object.assign(student, { assignedDate: date, assignedTime: time, remarks });
    addAudit(data, 'RESCHEDULED', `${student.studentId} ${date} ${time}`);
  });
}

export async function cancelAppointment(id, reason) {
  if (!String(reason || '').trim()) return fail('A cancellation reason is required.');
  return commitChange((data) => {
    const i = data.queue.findIndex((x) => x.id === id);
    if (i < 0) throw Error('Appointment no longer exists.');
    const student = data.queue.splice(i, 1)[0];
    data.consultations.unshift({ ...student, status: 'Cancelled', remarks: reason.trim(), closedAt: new Date().toISOString() });
    addAudit(data, 'CANCELLED', `${student.studentId} ${student.assignedDate} ${student.assignedTime}`);
  });
}

/** Completes a confirmed appointment and saves its examination record in one step. */
export async function completeConsultation(queueId, record) {
  const error = validateRecordInput(record, { requireVitals: true });
  if (error) return fail(error);
  return commitChange((data) => {
    const i = data.queue.findIndex((s) => s.id === queueId);
    if (i < 0) throw Error('Consultation is no longer in the confirmed queue.');
    const student = data.queue[i];
    if (!validDateTime(student.assignedDate, student.assignedTime)) throw Error('The appointment schedule is invalid.');
    const entry = formatRecordVitals({
      ...record,
      studentId: student.studentId,
      name: student.name,
      course: normalizeCourse(student.course),
      year: student.year,
      date: student.assignedDate,
    });
    const recordId = `new-${data.nextRecordId++}`;
    data.medicalRecords.unshift({
      ...entry, id: recordId, consultationId: student.id, time: student.assignedTime, service: 'Medical consultation',
    });
    data.queue.splice(i, 1);
    data.consultations.unshift({ ...student, status: 'Completed', recordId, closedAt: new Date().toISOString() });
    addAudit(data, 'COMPLETED', `${student.studentId} medical record ${recordId}`);
    rebuildStudentDirectory(data);
  });
}

// ---------------------------------------------------------------- medical records & students

/** Creates (recordId = null) or updates a medical record. */
export async function saveMedicalRecord(recordId, record) {
  const error = validateRecordInput(record);
  if (error) return fail(error);
  return commitChange((data) => {
    const value = formatRecordVitals(record);
    if (recordId != null) {
      const current = data.medicalRecords.find((r) => String(r.id) === String(recordId));
      if (!current) throw Error('Medical record not found.');
      Object.assign(current, value);
      addAudit(data, 'RECORD_UPDATED', String(current.id));
    } else {
      const id = `new-${data.nextRecordId++}`;
      data.medicalRecords.unshift({ ...value, id });
      addAudit(data, 'RECORD_CREATED', id);
    }
    rebuildStudentDirectory(data);
  });
}

/** Adds a student, or edits one when `isEdit` is true (the student ID cannot change). */
export async function saveStudent(entry, { isEdit }) {
  if (!entry.studentId || !entry.name || !entry.course || !entry.year) return fail('Complete all required fields.');
  return commitChange((data) => {
    const existing = data.students.find((s) => s.studentId === entry.studentId);
    if (isEdit) {
      if (!existing) throw Error('Student not found.');
      Object.assign(existing, entry);
      for (const list of [data.medicalRecords, data.requests, data.queue, data.consultations]) {
        for (const row of list) {
          if (row.studentId !== entry.studentId) continue;
          Object.assign(row, { name: entry.name, course: entry.course, year: entry.year });
          if ('classification' in row) row.classification = entry.classification;
        }
      }
      addAudit(data, 'STUDENT_UPDATED', entry.studentId);
    } else {
      if (existing) throw Error('A student with this ID already exists.');
      data.students.push(entry);
      addAudit(data, 'STUDENT_CREATED', entry.studentId);
    }
  });
}

export async function saveProfile(studentId, profile) {
  return commitChange((data) => {
    const student = data.students.find((s) => s.studentId === studentId);
    if (!student) throw Error('Patient not found.');
    student.profile = profile;
    addAudit(data, 'PROFILE_UPDATED', studentId);
  });
}

export async function saveVisitMeta(recordId, meta) {
  return commitChange((data) => {
    const record = data.medicalRecords.find((r) => String(r.id) === String(recordId));
    if (!record) throw Error('Visit not found.');
    Object.assign(record, meta);
    addAudit(data, 'VISIT_DOCUMENTED', String(recordId));
  });
}

// ---------------------------------------------------------------- patient side

export const DEMO_CODES = { pending: 'DEMO-PENDING-2026', accepted: 'DEMO-ACCEPTED-2026' };

function newReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(16);
  if (window.crypto?.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return 'CLN-' + Array.from(bytes, (n) => chars[n % chars.length]).join('');
}

function knownCodes(data) {
  const codes = new Set(Object.values(DEMO_CODES));
  for (const list of ['requests', 'queue', 'consultations'])
    for (const row of data[list]) if (row.externalRequestId) codes.add(row.externalRequestId);
  return codes;
}

const text = (v) => String(v ?? '').trim();

/**
 * Saves a patient booking as a pending clinic request.
 * `form` holds the booking form values. Resolves to { ok, request } with the referral code.
 */
export async function submitBooking(form) {
  const type = form.visitorType;
  const student = type === 'Student', faculty = type === 'Faculty', guest = type === 'Guest';
  if (!text(form.name) || !text(form.concern) || !text(form.serviceType) ||
      (student && !text(form.studentId)) || (faculty && !text(form.facultyId)))
    return fail('Please complete all required information.');

  let request;
  const result = commitChange((data) => {
    const known = knownCodes(data);
    let reference = '';
    for (let tries = 0; tries < 20 && (!reference || known.has(reference)); tries++) reference = newReferralCode();
    if (known.has(reference)) throw Error('Unable to create a unique referral code. Please try again.');

    const ids = [...data.requests, ...data.queue, ...data.consultations].map((r) => r.id).filter(Number.isInteger);
    request = {
      id: Math.max(3000, ...ids) + 1,
      externalRequestId: reference,
      visitorType: type,
      name: text(form.name),
      studentId: student ? text(form.studentId) : faculty ? 'FAC-' + text(form.facultyId) : 'GST-' + reference,
      facultyId: faculty ? text(form.facultyId) : '',
      guestRelation: guest ? text(form.guestRelation) : '',
      department: faculty ? text(form.department) : '',
      course: student ? text(form.course) : faculty ? text(form.department) || 'Faculty' : 'Not applicable',
      year: student ? text(form.year) : 'Not applicable',
      classification: student ? form.classification || 'Not specified' : 'Not applicable',
      serviceType: text(form.serviceType),
      concern: text(form.concern),
      details: text(form.details),
      preConsultation: {
        faintingHistory: form.faintingHistory || '',
        asthmaHistory: form.asthmaHistory || '',
        medicalConditions: text(form.medicalConditions),
        maintenanceMedication: form.maintenanceMedication || '',
        medicationDetails: text(form.medicationDetails),
        hasFoodAllergy: form.hasFoodAllergy || '',
        hasMedicationAllergy: form.hasMedicationAllergy || '',
        allergyDetails: text(form.allergyDetails),
        menstruationAge: text(form.menstruationAge),
        menstrualPain: form.menstrualPain || '',
        otherHealthInfo: text(form.otherHealthInfo),
      },
      submittedAt: new Date().toISOString(),
    };
    data.requests.push(request);
    addAudit(data, 'BOOKING_SUBMITTED', reference);
    rebuildStudentDirectory(data);
  });
  return result.ok ? { ok: true, request } : result;
}

/** Finds a booking by referral code. Returns { record, status } or null. */
export function lookupReferral(rawCode) {
  const code = text(rawCode).toUpperCase();
  if (!code) return null;
  const state = getState();
  for (const [list, status] of [['requests', 'Pending'], ['queue', 'Accepted'], ['consultations', null]]) {
    const row = state[list].find((x) => String(x.externalRequestId || '').toUpperCase() === code);
    if (row) return { record: row, status: status || row.status || 'Completed' };
  }
  if (code === DEMO_CODES.pending)
    return { record: { externalRequestId: code, visitorType: 'Student', name: 'Demo Student' }, status: 'Pending' };
  if (code === DEMO_CODES.accepted) {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return {
      record: {
        externalRequestId: code,
        visitorType: 'Guest',
        name: 'Demo Guest',
        assignedDate: d.toLocaleDateString('en-CA'),
        assignedTime: '09:30',
        remarks: 'Please arrive 10 minutes early and proceed to the clinic reception.',
      },
      status: 'Accepted',
    };
  }
  return null;
}
