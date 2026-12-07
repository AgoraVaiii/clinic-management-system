import { useState } from 'react';
import Modal from '../../common/Modal';
import { completeConsultation, completeProviderConsultation, saveMedicalRecord } from '../../../services/clinicService';
import { todayIso, normalizeCourse } from '../../../utils/format';
import { COURSE_OPTIONS, YEAR_LEVELS } from '../../../constants/options';

const FIELDS = [
  'studentId', 'name', 'course', 'year', 'date', 'time', 'bpSystolic', 'bpDiastolic', 'pr', 'rr', 'temperature', 'height', 'weight',
  'purpose', 'subjective', 'objective', 'diagnosis', 'treatmentManagement', 'physician', 'nod', 'remarks',
];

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
  const [error, setError] = useState(
    mode === 'complete' ? 'All four vital measurements are required to complete a consultation.' : '',
  );
  const lockIdentity = mode === 'complete' || mode === 'doctor';
  const lockIntake = mode === 'doctor';
  // Program and year level apply only to students. Faculty and guests show their own details instead.
  const patient = appointment || record || {};
  const visitorType = String(patient.visitorType || '').trim();
  const showProgram = mode === 'create'
    || (visitorType ? visitorType.toLowerCase() === 'student' : Boolean(String(values.course || '').trim()));
  const set = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));
  const setDigits = (name) => (e) => {
    const value = e.target.value;
    if (/^\d{0,3}$/.test(value)) setValues((v) => ({ ...v, [name]: value }));
  };
  const title = mode === 'complete' || mode === 'doctor'
    ? 'Consultation Documentation'
    : { create: 'Add Medical Record', edit: 'Edit Medical Record' }[mode];

  async function handleSubmit(e) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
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
        <label>Patient ID <input value={values.studentId} onChange={set('studentId')} required maxLength={12} pattern="\d{2}-\d{4}-\d{3}" placeholder="e.g. 22-1312-451" disabled={lockIdentity} /></label>
        <label>Patient Name <input value={values.name} onChange={set('name')} required maxLength={120} disabled={lockIdentity} /></label>
        {showProgram ? (
          <>
            <label>Program <input value={values.course} onChange={set('course')} required maxLength={100} list="coursesList" disabled={lockIdentity} /></label>
            <label>
              Year Level
              <select value={values.year} onChange={set('year')} required disabled={lockIdentity}>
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
        <label>Date of Consultation <input type="date" value={values.date} onChange={set('date')} required disabled={lockIdentity} /></label>
        <label>Time of Consultation <input type="time" value={values.time} onChange={set('time')} readOnly={lockIdentity} /></label>
        <label>Systolic BP (mmHg) <input type="text" inputMode="numeric" pattern="[0-9]*" value={values.bpSystolic} onChange={setDigits('bpSystolic')} maxLength={3} placeholder="120" disabled={lockIntake} /></label>
        <label>Diastolic BP (mmHg) <input type="text" inputMode="numeric" pattern="[0-9]*" value={values.bpDiastolic} onChange={setDigits('bpDiastolic')} maxLength={3} placeholder="80" disabled={lockIntake} /></label>
        <label>Pulse Rate (bpm) <input value={values.pr} onChange={set('pr')} maxLength={20} placeholder="e.g. 72 bpm" disabled={lockIntake} /></label>
        <label>Respiratory Rate (breaths/min) <input value={values.rr} onChange={set('rr')} maxLength={20} placeholder="e.g. 18" disabled={lockIntake} /></label>
        <label>Body Temperature (°C) <input value={values.temperature} onChange={set('temperature')} maxLength={25} placeholder="36.5" disabled={lockIntake} /></label>
        <label>Height (cm) <input value={values.height} onChange={set('height')} maxLength={25} placeholder="170" disabled={lockIntake} /></label>
        <label>Weight (kg) <input value={values.weight} onChange={set('weight')} maxLength={25} placeholder="65" disabled={lockIntake} /></label>
        <label className="form-wide">Purpose / Concern <input value={values.purpose} onChange={set('purpose')} required maxLength={250} disabled={lockIntake} /></label>
        {mode !== 'complete' && (
          <>
            <label>Subjective complaints <textarea value={values.subjective} onChange={set('subjective')} maxLength={1000} /></label>
            <label>Objective complaints <textarea value={values.objective} onChange={set('objective')} maxLength={1000} /></label>
            <label>Impression / Diagnosis <textarea value={values.diagnosis} onChange={set('diagnosis')} maxLength={1000} /></label>
            <label>Treatment / Management <textarea value={values.treatmentManagement} onChange={set('treatmentManagement')} maxLength={1000} /></label>
            <label>Doctor <input value={values.physician} onChange={set('physician')} maxLength={120} readOnly={mode === 'doctor'} /></label>
            <label>NOD <input value={values.nod} onChange={set('nod')} maxLength={120} /></label>
            <label className="form-wide">Remarks <textarea value={values.remarks} onChange={set('remarks')} maxLength={1000} /></label>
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
