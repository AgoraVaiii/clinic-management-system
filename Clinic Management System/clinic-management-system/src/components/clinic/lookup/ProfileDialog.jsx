import { useState } from 'react';
import Modal from '../../common/Modal';
import { saveProfile } from '../../../services/clinicService';

import { PROFILE_FIELDS } from '../../../constants/options';

function ProfileForm({ patient, onClose }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(Object.keys(PROFILE_FIELDS).map((k) => [k, patient.profile?.[k] || ''])),
  );
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const result = await saveProfile(patient.studentId, values);
    if (!result.ok) return setError(result.error);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 id="profileDialogTitle">Patient medical history</h2>
      <p className="notice">Fictional data only. Unknown information must not be treated as negative.</p>
      <div className="record-form-grid">
        {Object.entries(PROFILE_FIELDS).map(([key, label]) => (
          <label key={key}>
            {label}
            <input value={values[key]} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} />
          </label>
        ))}
      </div>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button className="approve" type="submit">Save history</button>
        <button type="button" className="neutral" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

/** Edit a patient's medical history & allergies. Props: open, patient, onClose */
export default function ProfileDialog({ open, patient, onClose }) {
  return (
    <Modal open={open && !!patient} onClose={onClose} labelledBy="profileDialogTitle">
      {patient && <ProfileForm patient={patient} onClose={onClose} />}
    </Modal>
  );
}
