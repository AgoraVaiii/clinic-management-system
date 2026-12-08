import { useState } from 'react';
import { createStaffAccount, DEFAULT_STAFF_PASSWORD } from '../../../services/staffStore';

const STAFF_ROLES = ['clinician', 'dentist', 'doctor'];

/** Admin form: create a staff account with the default password. */
export default function StaffCreateForm() {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('clinician');
  const [message, setMessage] = useState({ text: '', error: false });

  async function handleSubmit(e) {
    e.preventDefault();
    const result = await createStaffAccount(name, username, role);
    if (!result.ok) return setMessage({ text: result.error, error: true });
    setName('');
    setUsername('');
    setRole('clinician');
    setMessage({ text: result.message, error: false });
  }

  return (
    <section className="panel">
      <h2>Create staff account</h2>
      <p className="staff-text">
        New staff accounts receive the default password <strong>{DEFAULT_STAFF_PASSWORD}</strong>. Staff must change it
        at first sign-in.
      </p>
      <form onSubmit={handleSubmit}>
        <label className="staff-field">
          Full name
          <input required maxLength={100} placeholder="e.g. Dr. Reyes" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="staff-field">
          Username
          <input required minLength={3} maxLength={40} pattern="[A-Za-z0-9_.\-]+" placeholder="e.g. staff.reyes" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label className="staff-field">
          Role
          <select required value={role} onChange={(e) => setRole(e.target.value)}>
            {STAFF_ROLES.map((staffRole) => (
              <option key={staffRole} value={staffRole}>{staffRole[0].toUpperCase()}{staffRole.slice(1)}</option>
            ))}
          </select>
        </label>
        <button className="staff-primary" type="submit">Create Account</button>
      </form>
      <p className={`staff-msg ${message.error ? 'error' : ''}`} role="status">{message.text}</p>
    </section>
  );
}
