import { useState } from 'react';

/**
 * Shows a temporary password returned by the API. It is shown only once: the server keeps only a hash.
 * Props: username, password, onDismiss
 */
export default function TemporaryPassword({ username, password, onDismiss }) {
  const [copied, setCopied] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied('Copied.');
    } catch {
      setCopied('Copy failed. Select the password and copy it manually.');
    }
  }

  return (
    <div className="staff-warning temp-password" role="status">
      <div>Temporary password for <strong>{username}</strong>:</div>
      <code className="temp-password-value">{password}</code>
      <div className="staff-actions">
        <button type="button" className="neutral" onClick={copy}>Copy</button>
        <button type="button" className="neutral" onClick={onDismiss}>Done</button>
      </div>
      <div>
        This password is shown only once. Give it to the staff member privately. They must change it when they sign in.
        {copied && <> {copied}</>}
      </div>
    </div>
  );
}
