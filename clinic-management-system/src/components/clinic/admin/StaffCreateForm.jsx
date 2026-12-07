import { useState } from 'react';
import { createStaffAccount } from '../../../services/staffStore';
import TemporaryPassword from './TemporaryPassword';

const STAFF_ROLES = ['clinician', 'dentist', 'doctor'];

/** Admin form: create a staff account. The server generates a one-time temporary password. */
export default function StaffCreateForm() {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('clinician');
  const [message, setMessage] = useState({ text: '', error: false });
  const [credential, setCredential] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setCredential(null);
    const result = await createStaffAccount(name, username, role);
    if (!result.ok) return setMessage({ text: result.error, error: true });
    setName('');
    setUsername('');
    setRole('clinician');
    setMessage({ text: result.message, error: false });
    setCredential({ username: result.username, password: result.temporaryPassword });
  }

  return (
    <section className="panel">
      <h2>Create staff account</h2>
      <p className="staff-text">
        A random temporary password is generated for each new account and shown here once. The staff member must
        change it at first sign-in.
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
      {credential && (
        <TemporaryPassword username={credential.username} password={credential.password} onDismiss={() => setCredential(null)} />
      )}
    </section>
  );
}
