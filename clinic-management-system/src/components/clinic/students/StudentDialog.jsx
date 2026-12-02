import { useState } from 'react';
import Modal from '../../common/Modal';
import { saveStudent } from '../../../services/clinicService';
import { COURSE_OPTIONS, YEAR_LEVELS } from '../../../constants/options';

const KEYS = ['studentId', 'name', 'course', 'year', 'classification'];

function StudentForm({ student, onClose }) {
  const [values, setValues] = useState(() => Object.fromEntries(KEYS.map((k) => [k, student?.[k] || ''])));
  const [error, setError] = useState('');
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    const entry = Object.fromEntries(KEYS.map((k) => [k, values[k].trim()]));
    const result = await saveStudent(entry, { isEdit: !!student });
    if (!result.ok) return setError(result.error);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 id="studentDialogTitle">{student ? 'Edit Student' : 'Add Student'}</h2>
      <p className="notice">Fictional demonstration data only.</p>
      <div className="record-form-grid">
        <label>Student ID <input value={values.studentId} onChange={set('studentId')} required maxLength={12} pattern="\d{2}-\d{4}-\d{3}" placeholder="22-1312-451" readOnly={!!student} /></label>
        <label>Full Name <input value={values.name} onChange={set('name')} required maxLength={120} /></label>
        <label>Course <input value={values.course} onChange={set('course')} required maxLength={100} list="studentCoursesList" /></label>
        <label>
          Year Level
          <select value={values.year} onChange={set('year')} required>
            <option value="">Select year</option>
            {YEAR_LEVELS.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <label>
          Classification
          <select value={values.classification} onChange={set('classification')}>
            <option value="">Not specified</option>
            <option>NAS</option>
            <option>Non-NAS</option>
          </select>
        </label>
      </div>
      <datalist id="studentCoursesList">{COURSE_OPTIONS.map((c) => <option key={c} value={c} />)}</datalist>
      <p className="form-error" role="alert">{error}</p>
      <div className="actions">
        <button className="approve" type="submit">Save Student</button>
        <button className="neutral" type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

/** Add (student = null) or edit a student. Props: open, student, onClose */
export default function StudentDialog({ open, student = null, onClose }) {
  return (
    <Modal open={open} onClose={onClose} className="medium" labelledBy="studentDialogTitle">
      <StudentForm student={student} onClose={onClose} />
    </Modal>
  );
}
