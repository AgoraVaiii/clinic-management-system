import { useState } from 'react';
import { createClinician, DEFAULT_STAFF_PASSWORD } from '../../../services/staffStore';

/** Admin form: create a clinician account with the default password. */
export default function StaffCreateForm() {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState({ text: '', error: false });

  function handleSubmit(e) {
    e.preventDefault();
    const result = createClinician(name, username);
    if (!result.ok) return setMessage({ text: result.error, error: true });
    setName('');
    setUsername('');
    setMessage({ text: result.message, error: false });
  }

  return (
    <section className="panel">
      <h2>Create clinician account</h2>
      <p className="staff-text">New clinicians receive the temporary password <strong>{DEFAULT_STAFF_PASSWORD}</strong>.</p>
      <form onSubmit={handleSubmit}>
        <label className="staff-field">
          Full name
          <input required maxLength={100} placeholder="e.g. Dr. Reyes" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="staff-field">
          Username
          <input required minLength={3} maxLength={40} pattern="[A-Za-z0-9_.\-]+" placeholder="e.g. clinician.reyes" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <button className="staff-primary" type="submit">Create Account</button>
      </form>
      <p className={`staff-msg ${message.error ? 'error' : ''}`} role="status">{message.text}</p>
    </section>
  );
}
