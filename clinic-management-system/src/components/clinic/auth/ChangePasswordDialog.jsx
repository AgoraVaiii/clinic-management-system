import { useState } from 'react';
import Modal from '../../common/Modal';
import { changePassword, DEFAULT_STAFF_PASSWORD } from '../../../services/staffStore';

function PasswordForm({ isDefaultPrompt, onClose, onChanged }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    const result = await changePassword({ current, next, confirmation, isDefaultPrompt });
    if (!result.ok) return setError(result.error);
    onClose();
    onChanged?.();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 id="staffPasswordTitle">{isDefaultPrompt ? 'Change your default password' : 'Change password'}</h2>
      {isDefaultPrompt && (
        <p className="staff-warning">
          You signed in using the default password ({DEFAULT_STAFF_PASSWORD}). Please choose your own password. This
          reminder appears each time you sign in with the default password.
        </p>
      )}
      {!isDefaultPrompt && (
        <label className="staff-field">
          Current password
          <input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
      )}
      <label className="staff-field">
        New password
        <input type="password" minLength={8} maxLength={128} required autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      </label>
      <label className="staff-field">
        Confirm new password
        <input type="password" minLength={8} maxLength={128} required autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
      </label>
      <p className="staff-text">Use at least 8 characters and do not reuse the default password.</p>
      <p className="staff-msg error" role="alert">{error}</p>
      <div className="actions">
        <button type="button" className="neutral" onClick={onClose}>{isDefaultPrompt ? 'Change Later' : 'Cancel'}</button>
        <button type="submit" className="staff-primary">Save Password</button>
      </div>
    </form>
  );
}

/** Props: open, isDefaultPrompt (forced after signing in with 123456), onClose, onChanged */
export default function ChangePasswordDialog({ open, isDefaultPrompt = false, onClose, onChanged }) {
  return (
    <Modal open={open} onClose={onClose} className="narrow" labelledBy="staffPasswordTitle">
      <PasswordForm isDefaultPrompt={isDefaultPrompt} onClose={onClose} onChanged={onChanged} />
    </Modal>
  );
}
