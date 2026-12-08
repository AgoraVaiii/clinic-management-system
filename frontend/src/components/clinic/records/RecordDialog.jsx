import { useState } from 'react';
import Modal from '../../common/Modal';
import { completeConsultation, completeProviderConsultation, saveMedicalRecord } from '../../../services/clinicService';
import { todayIso, normalizeCourse } from '../../../utils/format';
import { COURSE_OPTIONS, YEAR_LEVELS } from '../../../constants/options';

const FIELDS = [
  'studentId', 'name', 'course', 'year', 'date', 'time', 'bpSystolic', 'bpDiastolic', 'pr', 'rr', 'temperature', 'height', 'weight',
  'purpose', 'subjective', 'objective', 'diagnosis', 'treatmentManagement', 'physician', 'nod', 'remarks',
];

const FIELD_LABELS = {
  studentId: 'Patient ID', name: 'Patient Name', course: 'Program', year: 'Year Level', date: 'Date of Consultation',
  bpSystolic: 'Systolic BP', bpDiastolic: 'Diastolic BP', temperature: 'Body Temperature', height: 'Height',
  weight: 'Weight', purpose: 'Purpose / Concern', pr: 'Pulse Rate', rr: 'Respiratory Rate',
  subjective: 'Subjective complaints', objective: 'Objective complaints', diagnosis: 'Impression / Diagnosis',
  treatmentManagement: 'Treatment / Management', nod: 'NOD', remarks: 'Remarks',
};
const VITAL_FIELDS = ['bpSystolic', 'bpDiastolic', 'temperature', 'height', 'weight'];

/** Extra fields each mode requires: the clinician's intake and the doctor's documentation. */
const MODE_REQUIRED = {
  complete: ['pr', 'rr'],
  doctor: ['subjective', 'objective', 'diagnosis', 'treatmentManagement', 'nod', 'remarks'],
};

/** Plausible ranges for vitals the service layer does not check. */
const RANGE_CHECKS = [
  ['pr', 30, 220, 'Pulse rate must be between 30 and 220 bpm.'],
  ['rr', 5, 60, 'Respiratory rate must be between 5 and 60 breaths/min.'],
];

const isBlank = (value) => !String(value || '').trim();

/** Keys of the fields this form requires right now. */
function requiredFieldSet(values, { mode, requireVitals, requireProgram }) {
  const keys = new Set(['studentId', 'name', 'date', 'purpose', ...(MODE_REQUIRED[mode] || [])]);
  if (requireProgram) ['course', 'year'].forEach((key) => keys.add(key));
  // Vitals are all-or-nothing: required for consultations, and once any one is entered elsewhere.
  if (requireVitals || VITAL_FIELDS.some((key) => !isBlank(values[key]))) VITAL_FIELDS.forEach((key) => keys.add(key));
  return keys;
}

/** Form fields an error message from validation or the API refers to, so they can be highlighted. */
function fieldsForError(message) {
  const text = String(message || '').toLowerCase();
  if (text.startsWith('check the blood pressure')) return VITAL_FIELDS;
  if (text.includes('blood pressure')) return ['bpSystolic', 'bpDiastolic'];
  if (text.startsWith('temperature')) return ['temperature'];
  if (text.startsWith('height')) return ['height'];
  if (text.startsWith('weight')) return ['weight'];
  if (text.startsWith('pulse rate')) return ['pr'];
  if (text.startsWith('respiratory rate')) return ['rr'];
  if (text.includes('diagnosis')) return ['diagnosis'];
  if (text.includes('consultation date')) return ['date'];
  if (text.includes('student id')) return ['studentId'];
  return [];
}

const currentTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

function splitBloodPressure(value) {
  const match = /^(\d{1,3})\s*\/\s*(\d{1,3})$/.exec(String(value || ''));
  return match ? { bpSystolic: match[1], bpDiastolic: match[2] } : { bpSystolic: '', bpDiastolic: '' };
}

function initialValues({ mode, record, appointment, prefill, providerName }) {
  const values = Object.fromEntries(FIELDS.map((k) => [k, '']));
  if ((mode === 'edit' || mode === 'doctor') && record) {
    FIELDS.filter((key) => key !== 'bpSystolic' && key !== 'bpDiastolic')
      .forEach((key) => (values[key] = record[key] || ''));
    Object.assign(values, splitBloodPressure(record.bp));
  }
  if (mode === 'doctor') values.physician = providerName || '';
  if (mode === 'complete' && appointment) {
    Object.assign(values, {
      studentId: appointment.studentId,
      name: appointment.name,
      course: normalizeCourse(appointment.course),
      year: appointment.year,
      date: appointment.assignedDate || todayIso(),
      time: currentTime(),
      purpose: appointment.concern || 'Consultation',
    });
  }
  if (mode === 'create') Object.assign(values, { date: todayIso(), time: currentTime() }, prefill);
  return values;
}

function RecordForm({ mode, record, appointment, prefill, providerName, onClose, onSaved }) {
  const [values, setValues] = useState(() => initialValues({ mode, record, appointment, prefill, providerName }));
  const [error, setError] = useState('');
  const [invalidFields, setInvalidFields] = useState(() => new Set());
  const lockIdentity = mode === 'complete' || mode === 'doctor';
  const lockIntake = mode === 'doctor';
  // Program and year level apply only to students. Faculty and guests show their own details instead.
  const patient = appointment || record || {};
  const visitorType = String(patient.visitorType || '').trim();
  const showProgram = mode === 'create'
    || (visitorType ? visitorType.toLowerCase() === 'student' : Boolean(String(values.course || '').trim()));
  const requireVitals = mode === 'complete' || mode === 'doctor';
  const clearInvalid = (name) => setInvalidFields((current) => {
    if (!current.has(name)) return current;
    const next = new Set(current);
    next.delete(name);
    return next;
  });
  const set = (name) => (e) => {
    setValues((v) => ({ ...v, [name]: e.target.value }));
    clearInvalid(name);
  };
  const setDigits = (name) => (e) => {
    const value = e.target.value;
    if (!/^\d{0,3}$/.test(value)) return;
    setValues((v) => ({ ...v, [name]: value }));
    clearInvalid(name);
  };
  /** Shared props for a form control: name, value, and the red highlight when it is missing. */
  const field = (name) => ({
    name,
    value: values[name],
    'aria-invalid': invalidFields.has(name) || undefined,
    className: invalidFields.has(name) ? 'field-invalid' : undefined,
  });
  const requiredFields = requiredFieldSet(values, { mode, requireVitals, requireProgram: showProgram });
  const required = (name) => (requiredFields.has(name) ? ' *' : '');
  const title = mode === 'complete' || mode === 'doctor'
    ? 'Consultation Documentation'
    : { create: 'Add Medical Record', edit: 'Edit Medical Record' }[mode];

  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const focusFirst = (keys) => keys.map((key) => form.querySelector(`[name="${key}"]:not(:disabled)`)).find(Boolean)?.focus();
    // FIELDS is in on-screen order, so the list and the focus follow the form from top to bottom.
    const missing = FIELDS.filter((key) => requiredFields.has(key) && isBlank(values[key]));
    setInvalidFields(new Set(missing));
    if (missing.length) {
      setError(`Complete the highlighted fields: ${missing.map((key) => FIELD_LABELS[key]).join(', ')}.`);
      focusFirst(missing);
      return;
    }
    const outOfRange = RANGE_CHECKS.filter(([key, min, max]) => {
      if (isBlank(values[key])) return false;
      const number = Number.parseFloat(String(values[key]));
      return !Number.isFinite(number) || number < min || number > max;
    });
    if (outOfRange.length) {
      setInvalidFields(new Set(outOfRange.map(([key]) => key)));
      setError(outOfRange.map(([, , , message]) => message).join(' '));
      focusFirst(outOfRange.map(([key]) => key));
      return;
    }
    // Format checks the browser knows about, such as the Patient ID pattern.
    const badFormat = [...form.elements].filter((el) => el.name && !el.disabled && !el.checkValidity()).map((el) => el.name);
    if (badFormat.length) {
      setInvalidFields(new Set(badFormat));
      setError(`Check the format of the highlighted fields: ${badFormat.map((key) => FIELD_LABELS[key] || key).join(', ')}.`);
      focusFirst(badFormat);
      return;
    }
    const fields = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v).trim()]));
    const { bpSystolic, bpDiastolic, ...recordFields } = fields;
    const trimmed = {
      ...recordFields,
      bp: bpSystolic || bpDiastolic ? `${bpSystolic}/${bpDiastolic}` : '',
      ...(mode === 'complete'
        ? { time: currentTime() }
        : mode === 'doctor' ? { time: values.time || currentTime() } : {}),
    };
    const options = { requireProgram: showProgram };
    const result =
      mode === 'complete' ? await completeConsultation(appointment.id, trimmed, options)
        : mode === 'doctor' ? await completeProviderConsultation(appointment.id, trimmed, providerName, options)
        : await saveMedicalRecord(mode === 'edit' ? record.id : null, trimmed, options);
    if (!result.ok) {
      const fields = fieldsForError(result.error);
      setInvalidFields(new Set(fields));
      focusFirst(fields);
      setError(result.error);
      return;
    }
    onSaved?.();
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2 id="recordDialogTitle">{title}</h2>
      {(mode === 'complete' || mode === 'doctor') && (
        <p className="consultation-description">
          {mode === 'complete'
            ? 'Record the patient details and vital signs before routing the consultation to the appropriate provider.'
            : 'Record the patient&apos;s clinical findings, diagnosis, and treatment during the consultation.'}
        </p>
      )}
      <p className="notice">Only fictional demonstration data may be entered.</p>
      <div className="record-form-grid">
        <label>Patient ID <input {...field('studentId')} onChange={set('studentId')} required maxLength={12} pattern="\d{2}-\d{4}-\d{3}" placeholder="e.g. 22-1312-451" disabled={lockIdentity} /></label>
        <label>Patient Name <input {...field('name')} onChange={set('name')} required maxLength={120} disabled={lockIdentity} /></label>
        {showProgram ? (
          <>
            <label>Program <input {...field('course')} onChange={set('course')} required maxLength={100} list="coursesList" disabled={lockIdentity} /></label>
            <label>
              Year Level
              <select {...field('year')} onChange={set('year')} required disabled={lockIdentity}>
                <option value="">Select year</option>
                {YEAR_LEVELS.map((y) => <option key={y}>{y}</option>)}
              </select>
            </label>
          </>
        ) : (
          <>
            <label>Patient Type <input value={visitorType || 'Non-student'} disabled /></label>
            {visitorType.toLowerCase() === 'guest' ? (
              <label>Relationship to School <input value={patient.guestRelation || 'Not provided'} disabled /></label>
            ) : (
              <label>Department / Office <input value={patient.department || 'Not provided'} disabled /></label>
            )}
          </>
        )}
        <label>Date of Consultation <input type="date" {...field('date')} onChange={set('date')} required disabled={lockIdentity} /></label>
        <label>Time of Consultation <input type="time" value={values.time} onChange={set('time')} readOnly={lockIdentity} /></label>
        <label>Systolic BP (mmHg){required('bpSystolic')} <input type="text" inputMode="numeric" pattern="[0-9]*" {...field('bpSystolic')} onChange={setDigits('bpSystolic')} maxLength={3} placeholder="e.g. 120" disabled={lockIntake} /></label>
        <label>Diastolic BP (mmHg){required('bpDiastolic')} <input type="text" inputMode="numeric" pattern="[0-9]*" {...field('bpDiastolic')} onChange={setDigits('bpDiastolic')} maxLength={3} placeholder="e.g. 80" disabled={lockIntake} /></label>
        <label>Pulse Rate (bpm){required('pr')} <input {...field('pr')} onChange={set('pr')} maxLength={20} placeholder="e.g. 72 bpm" disabled={lockIntake} /></label>
        <label>Respiratory Rate (breaths/min){required('rr')} <input {...field('rr')} onChange={set('rr')} maxLength={20} placeholder="e.g. 18" disabled={lockIntake} /></label>
        <label>Body Temperature (°C){required('temperature')} <input {...field('temperature')} onChange={set('temperature')} maxLength={25} placeholder="e.g. 36.5" disabled={lockIntake} /></label>
        <label>Height (cm){required('height')} <input {...field('height')} onChange={set('height')} maxLength={25} placeholder="e.g. 170" disabled={lockIntake} /></label>
        <label>Weight (kg){required('weight')} <input {...field('weight')} onChange={set('weight')} maxLength={25} placeholder="e.g. 65" disabled={lockIntake} /></label>
        <label className="form-wide">Purpose / Concern{required('purpose')} <input {...field('purpose')} onChange={set('purpose')} required maxLength={250} disabled={lockIntake} /></label>
        {mode !== 'complete' && (
          <>
            <label>Subjective complaints{required('subjective')} <textarea {...field('subjective')} onChange={set('subjective')} maxLength={1000} /></label>
            <label>Objective complaints{required('objective')} <textarea {...field('objective')} onChange={set('objective')} maxLength={1000} /></label>
            <label>Impression / Diagnosis{required('diagnosis')} <textarea {...field('diagnosis')} onChange={set('diagnosis')} maxLength={1000} /></label>
            <label>Treatment / Management{required('treatmentManagement')} <textarea {...field('treatmentManagement')} onChange={set('treatmentManagement')} maxLength={1000} /></label>
            <label>Doctor <input value={values.physician} onChange={set('physician')} maxLength={120} readOnly={mode === 'doctor'} /></label>
            <label>NOD{required('nod')} <input {...field('nod')} onChange={set('nod')} maxLength={120} /></label>
            <label className="form-wide">Remarks{required('remarks')} <textarea {...field('remarks')} onChange={set('remarks')} maxLength={1000} /></label>
          </>
        )}
      </div>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button type="submit" className="approve">
          {mode === 'complete' ? 'Send to Specialist' : mode === 'doctor' ? 'Record Consultation' : 'Save Medical Record'}
        </button>
        <button type="button" className="neutral" onClick={onClose}>Cancel</button>
      </div>
      <datalist id="coursesList">
        {COURSE_OPTIONS.map((c) => <option key={c} value={c} />)}
      </datalist>
    </form>
  );
}

/**
 * Add / edit a medical record, or complete a consultation.
 * Props:
 *  - open, onClose, onSaved
 *  - mode: 'create' | 'edit' | 'complete'
 *  - record (edit), appointment (complete: the queue item), prefill (create: initial values)
 */
export default function RecordDialog({ open, onClose, ...props }) {
  return (
    <Modal open={open} onClose={onClose} className="wide" labelledBy="recordDialogTitle">
      <RecordForm {...props} onClose={onClose} />
    </Modal>
  );
}
