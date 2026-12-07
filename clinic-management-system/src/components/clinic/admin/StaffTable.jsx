import { useState } from 'react';
import { deleteStaffAccount, resetPassword, useAuth, DEFAULT_STAFF_PASSWORD } from '../../../services/staffStore';

const ROLE_LABELS = { admin: 'Administrator', clinician: 'Clinician', dentist: 'Dentist', doctor: 'Doctor' };

/** Admin table of active staff accounts with "Reset Password" and "Deactivate Account". */
export default function StaffTable() {
  const { accounts, session } = useAuth();
  const [message, setMessage] = useState({ text: '', error: false });
  const activeAccounts = accounts.filter((a) => a.active);

  async function handleReset(username) {
    if (!confirm(`Reset the password for ${username}? It will be set to the default password (${DEFAULT_STAFF_PASSWORD}) and their open sessions signed out.`)) return;
    const result = await resetPassword(username);
    if (!result.ok) return setMessage({ text: result.error, error: true });
    setMessage({ text: result.message, error: false });
  }

  async function handleDelete(account) {
    if (!confirm(`Deactivate ${account.name} (${account.username})? They will be signed out and can no longer sign in. Their clinic history is kept.`)) return;
    const result = await deleteStaffAccount(account.username);
    setMessage({ text: result.ok ? result.message : result.error, error: !result.ok });
  }

  return (
    <section className="panel">
      <h2>Manage staff accounts</h2>
      <p className="staff-text">Reset forgotten passwords to the default ({DEFAULT_STAFF_PASSWORD}). Staff must change it when signing in.</p>
      <div style={{ marginTop: 16, overflow: 'auto' }}>
        <table className="staff-table">
          <thead>
            <tr><th>NAME / USERNAME</th><th>ROLE</th><th>PASSWORD STATUS</th><th>ACTION</th></tr>
          </thead>
          <tbody>
            {activeAccounts.map((a) => {
              const isSelf = session?.username === a.username;
              return (
                <tr key={a.username}>
                  <td>
                    <strong>{a.name}</strong>
                    <div className="staff-username">{a.username}</div>
                  </td>
                  <td>{ROLE_LABELS[a.role] || 'Unknown'}</td>
                  <td>
                    <span className={`staff-pill ${a.mustChangePassword ? 'pending' : ''}`}>
                      {a.mustChangePassword ? 'Default password' : 'Changed'}
                    </span>
                  </td>
                  <td>
                    <div className="staff-actions">
                      <button
                        type="button"
                        className="neutral"
                        disabled={isSelf}
                        title={isSelf ? 'Use Change Password for your own account.' : undefined}
                        onClick={() => handleReset(a.username)}
                      >
                        Reset Password
                      </button>
                      <button
                        type="button"
                        className="decline"
                        disabled={isSelf}
                        title={isSelf ? 'You cannot deactivate the account you are currently signed in with.' : undefined}
                        onClick={() => handleDelete(a)}
                      >
                        Deactivate Account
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
