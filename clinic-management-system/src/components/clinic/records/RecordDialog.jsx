import { useState } from 'react';
import Modal from '../../common/Modal';
import { completeConsultation, saveMedicalRecord } from '../../../services/clinicService';
import { todayIso, normalizeCourse } from '../../../utils/format';
import { COURSE_OPTIONS, YEAR_LEVELS } from '../../../constants/options';

const FIELDS = [
  'studentId', 'name', 'course', 'year', 'date', 'time', 'bp', 'pr', 'rr', 'temperature', 'height', 'weight',
  'purpose', 'subjective', 'objective', 'diagnosis', 'treatmentManagement', 'physician', 'nod', 'remarks',
];

function initialValues({ mode, record, appointment, prefill }) {
  const values = Object.fromEntries(FIELDS.map((k) => [k, '']));
  if (mode === 'edit' && record) FIELDS.forEach((k) => (values[k] = record[k] || ''));
  if (mode === 'complete' && appointment) {
    Object.assign(values, {
      studentId: appointment.studentId,
      name: appointment.name,
      course: normalizeCourse(appointment.course),
      year: appointment.year,
      date: appointment.assignedDate || todayIso(),
      time: appointment.assignedTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      purpose: appointment.concern || 'Consultation',
    });
  }
  if (mode === 'create') Object.assign(values, { date: todayIso(), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) }, prefill);
  return values;
}

function RecordForm({ mode, record, appointment, prefill, onClose, onSaved }) {
  const [values, setValues] = useState(() => initialValues({ mode, record, appointment, prefill }));
  const [error, setError] = useState(
    mode === 'complete' ? 'All four vital measurements are required to complete a consultation.' : '',
  );
  const lockIdentity = mode === 'complete';
  const set = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));
  const title = { create: 'Add Medical Record', edit: 'Edit Medical Record', complete: 'Complete Consultation — Enter Examination' }[mode];

  async function handleSubmit(e) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    const trimmed = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v).trim()]));
    const result =
      mode === 'complete' ? await completeConsultation(appointment.id, trimmed)
        : await saveMedicalRecord(mode === 'edit' ? record.id : null, trimmed);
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
      <p className="notice">Only fictional demonstration data may be entered.</p>
      <div className="record-form-grid">
        <label>Student ID <input value={values.studentId} onChange={set('studentId')} required maxLength={12} pattern="\d{2}-\d{4}-\d{3}" placeholder="e.g. 22-1312-451" disabled={lockIdentity} /></label>
        <label>Student Name <input value={values.name} onChange={set('name')} required maxLength={120} disabled={lockIdentity} /></label>
        <label>Course <input value={values.course} onChange={set('course')} required maxLength={100} list="coursesList" disabled={lockIdentity} /></label>
        <label>
          Year Level
          <select value={values.year} onChange={set('year')} required disabled={lockIdentity}>
            <option value="">Select year</option>
            {YEAR_LEVELS.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <label>Consultation Date <input type="date" value={values.date} onChange={set('date')} required disabled={lockIdentity} /></label>
        <label>Time <input type="time" value={values.time} onChange={set('time')} /></label>
        <label>Blood Pressure (mmHg) <input value={values.bp} onChange={set('bp')} maxLength={25} placeholder="120/80" /></label>
        <label>Pulse Rate (PR) <input value={values.pr} onChange={set('pr')} maxLength={20} placeholder="e.g. 72 bpm" /></label>
        <label>Respiratory Rate (RR) <input value={values.rr} onChange={set('rr')} maxLength={20} placeholder="e.g. 18 bpm" /></label>
        <label>Temperature (°C) <input value={values.temperature} onChange={set('temperature')} maxLength={25} placeholder="36.5" /></label>
        <label>Height (cm) <input value={values.height} onChange={set('height')} maxLength={25} placeholder="170" /></label>
        <label>Weight (kg) <input value={values.weight} onChange={set('weight')} maxLength={25} placeholder="65" /></label>
        <label className="form-wide">Purpose / Concern <input value={values.purpose} onChange={set('purpose')} required maxLength={250} /></label>
        <label>Subjective complaints <textarea value={values.subjective} onChange={set('subjective')} maxLength={1000} /></label>
        <label>Objective complaints <textarea value={values.objective} onChange={set('objective')} maxLength={1000} /></label>
        <label>Impression / Diagnosis <textarea value={values.diagnosis} onChange={set('diagnosis')} maxLength={1000} /></label>
        <label>Treatment / Management <textarea value={values.treatmentManagement} onChange={set('treatmentManagement')} maxLength={1000} /></label>
        <label>Doctor <input value={values.physician} onChange={set('physician')} maxLength={120} /></label>
        <label>NOD <input value={values.nod} onChange={set('nod')} maxLength={120} /></label>
        <label className="form-wide">Remarks <textarea value={values.remarks} onChange={set('remarks')} maxLength={1000} /></label>
      </div>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button type="submit" className="approve">Save Medical Record</button>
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
