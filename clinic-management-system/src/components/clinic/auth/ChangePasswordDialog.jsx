import { useState } from 'react';
import PasswordInput from '../../common/PasswordInput';
import Modal from '../../common/Modal';
import { changePassword } from '../../../services/staffStore';

function PasswordForm({ isDefaultPrompt, onClose, onChanged }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    let result;
    try {
      result = await changePassword({ current, next, confirmation });
    } catch {
      result = { ok: false, error: 'Could not save your password. Please try again.' };
    }
    if (!result.ok) return setError(result.error);
    if (!isDefaultPrompt) onClose();
    onChanged?.();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 id="staffPasswordTitle">{isDefaultPrompt ? 'Change your temporary password' : 'Change password'}</h2>
      {isDefaultPrompt && (
        <p className="staff-warning">
          You signed in with a temporary password. Choose your own password to continue. Until you do, you can only
          change your password or log out.
        </p>
      )}
      <label className="staff-field">
        {isDefaultPrompt ? 'Temporary password' : 'Current password'}
        <PasswordInput autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
      </label>
      <label className="staff-field">
        New password
        <PasswordInput minLength={8} maxLength={72} required autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      </label>
      <label className="staff-field">
        Confirm new password
        <PasswordInput minLength={8} maxLength={72} required autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
      </label>
      <p className="staff-text">Use at least 8 characters, different from your current password.</p>
      <p className="staff-msg error" role="alert">{error}</p>
      <div className="actions">
        <button type="button" className="neutral" onClick={onClose}>{isDefaultPrompt ? 'Log Out' : 'Cancel'}</button>
        <button type="submit" className="staff-primary">Save Password</button>
      </div>
    </form>
  );
}

/**
 * Props: open, isDefaultPrompt (forced after signing in with a temporary password), onClose, onChanged.
 * In the forced prompt, onClose should log the user out: the API allows nothing else until the password changes.
 */
export default function ChangePasswordDialog({ open, isDefaultPrompt = false, onClose, onChanged }) {
  return (
    <Modal open={open} onClose={onClose} className="narrow" labelledBy="staffPasswordTitle">
      <PasswordForm isDefaultPrompt={isDefaultPrompt} onClose={onClose} onChanged={onChanged} />
    </Modal>
  );
}
