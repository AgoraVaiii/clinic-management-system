import { useState } from 'react';
import { deleteStaffAccount, resetPassword, useAuth, DEFAULT_STAFF_PASSWORD } from '../../../services/staffStore';

const ROLE_LABELS = { admin: 'Administrator', clinician: 'Clinician', dentist: 'Dentist', doctor: 'Doctor' };

/** Admin table of staff accounts with "Reset Password". */
export default function StaffTable() {
  const { accounts, session } = useAuth();
  const [message, setMessage] = useState({ text: '', error: false });

  async function handleReset(username) {
    if (!confirm(`Reset ${username} password to ${DEFAULT_STAFF_PASSWORD}?`)) return;
    const result = await resetPassword(username);
    if (!result.ok) return setMessage({ text: result.error, error: true });
    if (!result.loggedOut) setMessage({ text: result.message, error: false });
  }

  async function handleDelete(account) {
    if (!confirm(`Delete ${account.name} (${account.username})? This will permanently remove the staff account.`)) return;
    const result = await deleteStaffAccount(account.username);
    setMessage({ text: result.ok ? result.message : result.error, error: !result.ok });
  }

  return (
    <section className="panel">
      <h2>Manage staff accounts</h2>
      <p className="staff-text">Reset forgotten passwords to the default. Staff will be prompted to change their password when signing in.</p>
      <div style={{ marginTop: 16, overflow: 'auto' }}>
        <table className="staff-table">
          <thead>
            <tr><th>NAME / USERNAME</th><th>ROLE</th><th>PASSWORD STATUS</th><th>ACTION</th></tr>
          </thead>
          <tbody>
            {accounts.map((a) => {
              const isDefault = a.mustChangePassword === true;
              return (
                <tr key={a.username}>
                  <td>
                    <strong>{a.name}</strong>
                    <div className="staff-username">{a.username}</div>
                  </td>
                  <td>{ROLE_LABELS[a.role] || 'Unknown'}</td>
                  <td><span className={`staff-pill ${isDefault ? 'pending' : ''}`}>{isDefault ? 'Default password' : 'Changed'}</span></td>
                  <td>
                    <div className="staff-actions">
                      <button type="button" className="neutral" onClick={() => handleReset(a.username)}>Reset Password</button>
                      <button
                        type="button"
                        className="decline"
                        disabled={session?.username === a.username}
                        title={session?.username === a.username ? 'You cannot delete the account you are currently signed in with.' : undefined}
                        onClick={() => handleDelete(a)}
                      >
                        Delete Account
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className={`staff-msg ${message.error ? 'error' : ''}`} role="status">{message.text}</p>
    </section>
  );
}
