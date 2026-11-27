import { useState } from 'react';
import Modal from '../../common/Modal';
import { saveVisitMeta } from '../../../services/clinicService';

import { SERVICE_TYPES, CASE_CATEGORIES } from '../../../constants/options';
const KEYS = ['time', 'service', 'category', 'diagnosis', 'physician', 'assistance'];

function VisitMetaForm({ record, onClose }) {
  const [values, setValues] = useState(() => Object.fromEntries(KEYS.map((k) => [k, record[k] || ''])));
  const [error, setError] = useState('');
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const result = await saveVisitMeta(record.id, values);
    if (!result.ok) return setError(result.error);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 id="visitMetaTitle">Visit documentation</h2>
      <p className="notice">Diagnosis is to be entered by the physician. Use fictional data only.</p>
      <div className="record-form-grid">
        <label>Time<input type="time" value={values.time} onChange={set('time')} /></label>
        <label>
          Service type
          <select value={values.service} onChange={set('service')}>
            <option value="">Not recorded</option>
            {SERVICE_TYPES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Case category
          <select value={values.category} onChange={set('category')}>
            <option value="">Unclassified</option>
            {CASE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Diagnosis<input value={values.diagnosis} onChange={set('diagnosis')} /></label>
        <label>Assigned physician<input value={values.physician} onChange={set('physician')} /></label>
        <label>Assistance / notes<input value={values.assistance} onChange={set('assistance')} placeholder="e.g. wheelchair, outside clinic" /></label>
      </div>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button className="approve" type="submit">Save details</button>
        <button type="button" className="neutral" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

/** Edit time, service, category, diagnosis, physician and notes of a visit. Props: open, record, onClose */
export default function VisitMetaDialog({ open, record, onClose }) {
  return (
    <Modal open={open && !!record} onClose={onClose} labelledBy="visitMetaTitle">
      {record && <VisitMetaForm record={record} onClose={onClose} />}
    </Modal>
  );
}
