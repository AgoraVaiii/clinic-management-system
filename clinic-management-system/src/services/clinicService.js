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

export async function confirmRequest(id, { remarks = '' } = {}) {
  return commitChange((data) => {
    const i = data.requests.findIndex((s) => s.id === id);
    if (i < 0) throw Error('Request not found.');
    const s = data.requests[i];
    if (data.queue.some((x) => String(x.studentId).toLowerCase() === String(s.studentId).toLowerCase()))
      throw Error('This student is already in the clinic queue.');
    const { date: _d, preferredTime: _t, ...confirmed } = data.requests.splice(i, 1)[0];
    data.queue.push({ ...confirmed, remarks: remarks || 'Accepted by clinic staff.' });
    addAudit(data, 'ACCEPTED', s.studentId);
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

/** Saves the clinician's intake and routes an accepted request to its provider. */
export async function completeConsultation(queueId, record) {
  const error = validateRecordInput(record, { requireVitals: true });
  if (error) return fail(error);
  return commitChange((data) => {
    const i = data.queue.findIndex((s) => s.id === queueId);
    if (i < 0) throw Error('Consultation is no longer in the confirmed queue.');
    const student = data.queue[i];
    const isDental = String(student.serviceType || '').trim().toLowerCase() === 'dental consultation';
    const service = student.serviceType || 'Medical consultation';
    const entry = formatRecordVitals({
      ...record,
      studentId: student.studentId,
      name: student.name,
      course: normalizeCourse(student.course),
      year: student.year,
      date: record.date || todayIso(),
    });
    const recordId = `new-${data.nextRecordId++}`;
    data.medicalRecords.unshift({
      ...entry,
      id: recordId,
      consultationId: student.id,
      time: record.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      service,
    });
    data.queue.splice(i, 1);
    data.consultations.unshift({
      ...student,
      status: isDental ? 'Awaiting dentist' : 'Awaiting doctor',
      recordId,
      referredAt: new Date().toISOString(),
    });
    addAudit(data, isDental ? 'REFERRED_TO_DENTIST' : 'REFERRED_TO_DOCTOR', `${student.studentId} medical record ${recordId}`);
    rebuildStudentDirectory(data);
  });
}

/** Saves a doctor's clinical note and closes its assigned consultation. */
export async function completeProviderConsultation(consultationId, record, providerName) {
  const error = validateRecordInput(record, { requireVitals: true });
  if (error) return fail(error);
  if (!String(providerName || '').trim()) return fail('The doctor account must have a display name.');
  return commitChange((data) => {
    const consultation = data.consultations.find((item) => item.id === consultationId);
    if (!consultation || consultation.status !== 'Awaiting doctor')
      throw Error('This consultation is no longer awaiting a doctor.');
    const current = data.medicalRecords.find((item) => String(item.id) === String(consultation.recordId));
    if (!current) throw Error('The intake record for this consultation could not be found.');
    Object.assign(current, formatRecordVitals({
      ...current,
      ...record,
      physician: String(providerName).trim(),
      service: consultation.serviceType || current.service,
    }));
    consultation.status = 'Completed';
    consultation.doctorName = String(providerName).trim();
    consultation.closedAt = new Date().toISOString();
    addAudit(data, 'DOCTOR_CONSULTATION_COMPLETED', `${consultation.studentId} medical record ${current.id}`);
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
  if (!/^\d{2}-\d{4}-\d{3}$/.test(entry.studentId)) return fail('Student ID must use the 2-4-3 digit format (for example, 22-1312-451).');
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

/** Deletes a patient and all clinic data linked to their student ID. */
export async function deletePatientRecord(studentId) {
  const id = String(studentId || '').trim();
  if (!id) return fail('Select a patient before deleting a record.');

  return commitChange((data) => {
    if (!data.students.some((student) => student.studentId === id))
      throw Error('Patient not found.');

    data.students = data.students.filter((student) => student.studentId !== id);
    for (const list of ['medicalRecords', 'dentalRecords', 'requests', 'queue', 'consultations']) {
      data[list] = data[list].filter((record) => record.studentId !== id);
    }

    addAudit(data, 'STUDENT_DELETED', id);
    rebuildStudentDirectory(data);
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

export async function saveDentalRecord(studentId, teeth, remarks = '', consultationId = null) {
  if (!studentId) return fail('Select a student first.');
  if (!Array.isArray(teeth) || !teeth.length) return fail('Mark at least one tooth before adding the dental record.');
  return commitChange((data) => {
    const student = data.students.find((s) => s.studentId === studentId);
    if (!student) throw Error('Patient not found.');
    const consultation = consultationId
      ? data.consultations.find((item) => item.id === consultationId)
      : null;
    if (consultationId && (!consultation || consultation.status !== 'Awaiting dentist'))
      throw Error('This dental consultation is no longer awaiting a dentist.');
    if (consultation && consultation.studentId !== studentId)
      throw Error('The selected patient does not match this dental consultation.');
    const entry = {
      id: `dental-${data.nextRecordId++}`,
      studentId,
      name: student.name,
      date: todayIso(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      teeth: teeth.map((number) => ({ number })),
      odontogram: [...teeth],
      numberingSystem: 'Chart 1–32',
      remarks: String(remarks || '').trim(),
    };
    data.dentalRecords.unshift(entry);
    if (consultation) {
      consultation.status = 'Completed';
      consultation.dentalRecordId = entry.id;
      consultation.closedAt = new Date().toISOString();
    }
    addAudit(data, 'DENTAL_RECORD_CREATED', `${studentId} teeth ${teeth.join(', ')}`);
    if (consultation) addAudit(data, 'DENTAL_CONSULTATION_COMPLETED', `${studentId} dental record ${entry.id}`);
  });
}

// ---------------------------------------------------------------- patient side

function newReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(16);
  if (window.crypto?.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return 'CLN-' + Array.from(bytes, (n) => chars[n % chars.length]).join('');
}

function knownCodes(data) {
  const codes = new Set();
  for (const list of ['requests', 'queue', 'consultations'])
    for (const row of data[list]) if (row.externalRequestId) codes.add(row.externalRequestId);
  return codes;
}

const text = (v) => String(v ?? '').trim();

export function findExistingPatient(form) {
  const state = getState();
  const name = text(form.name).toLowerCase();
  const type = form.visitorType;

  const identifier = type === 'Student'
    ? text(form.studentId)
    : type === 'Faculty'
      ? text(form.facultyId)
      : '';

  const recordLists = [
    state.students,
    state.medicalRecords,
    state.requests,
    state.queue,
    state.consultations,
  ];

  return recordLists.some((rows) => rows.some((row) => {
    if (text(row.name).toLowerCase() !== name) return false;
    if (type === 'Guest') return true;

    const rowId = type === 'Student'
      ? text(row.studentId)
      : type === 'Faculty'
        ? (text(row.facultyId) || text(row.studentId).replace(/^FAC-/, ''))
        : '';

    return rowId.toLowerCase() === identifier.toLowerCase();
  }));
}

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
  if (student && !/^\d{2}-\d{4}-\d{3}$/.test(text(form.studentId)))
    return fail('Student ID must use the 2-4-3 digit format (for example, 22-1312-451).');
  if (typeof form.hasVisitedClinic !== 'boolean')
    return fail('Please confirm whether you have visited the clinic before.');
  if (!text(form.emergencyRelation))
    return fail('Please provide the emergency contact relationship.');

  const existingPatient = findExistingPatient(form);
  if (form.hasVisitedClinic && !existingPatient)
    return fail('No existing records found in the system.');
  if (!form.hasVisitedClinic && existingPatient)
    return fail(type === 'Guest'
      ? 'Existing record found under this name.'
      : 'Existing record found under this name and ID number.');
  const firstVisitProfile = form.hasVisitedClinic ? {} : Object.fromEntries(
    Object.entries(form.firstVisitProfile || {}).map(([key, value]) => [key, text(value)]),
  );
  const requiredFirstVisitFields = ['address', 'birthdate', 'age', 'status', 'sex', 'bloodType', 'immunization'];
  if (!form.hasVisitedClinic && requiredFirstVisitFields.some((key) => !firstVisitProfile[key]))
    return fail('Please complete all first-visit patient information.');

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
      hasVisitedClinic: form.hasVisitedClinic,
      preConsultation: {
        ...Object.fromEntries(Object.entries(form).filter(([key]) =>
          key.startsWith('diagnosis') ||
          key.startsWith('healthQuestion') ||
          key.startsWith('emergency') ||
          key === 'truthfulAnswers' ||
          key === 'reportChanges'
        )),
      },
      submittedAt: new Date().toISOString(),
    };
    data.requests.push(request);
    const visitProfile = {
      ...firstVisitProfile,
      ...(student ? { courseYear: `${text(form.course)} - ${text(form.year)}` } : {}),
      emergencyName: text(form.emergencyName),
      emergencyRelation: text(form.emergencyRelation),
      emergencyNumber: text(form.emergencyMobile),
    };
    if (student) {
      let patient = data.students.find((s) => s.studentId === request.studentId);
      if (patient) {
        patient.profile = request.profile = {
          ...patient.profile,
          medicalHistory: Object.entries(request.preConsultation)
            .filter(([key, value]) => (key.startsWith('diagnosis') || key.startsWith('healthQuestion')) && value === 'Yes')
            .map(([key]) => key).join(', '),
          maintenanceMedications: Object.entries(request.preConsultation)
            .filter(([key]) => key === 'healthQuestion10' || key === 'healthQuestion9')
            .map(([, value]) => value).join('; '),
          ...visitProfile,
        };
      } else if (Object.keys(firstVisitProfile).length) {
        request.profile = visitProfile;
      }
    } else if (Object.keys(firstVisitProfile).length) {
      request.profile = visitProfile;
    }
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
    if (row) {
      const currentStatus = status || row.status || 'Completed';
      const visibleStatus = currentStatus === 'Awaiting doctor' || currentStatus === 'Awaiting dentist'
        ? 'Accepted'
        : currentStatus;
      return { record: row, status: visibleStatus };
    }
  }
  return null;
}
