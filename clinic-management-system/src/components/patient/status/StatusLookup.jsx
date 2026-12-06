import { useEffect, useState } from 'react';
import { lookupReferral } from '../../../services/clinicService';
import StatusResult from './StatusResult';

/**
 * Referral code form + result. The result updates live when the clinic confirms the request.
 * Props: initialCode (optional) — checks this code immediately.
 */
export default function StatusLookup({ initialCode = '' }) {
  const [input, setInput] = useState(initialCode);
  const [checkedCode, setCheckedCode] = useState(initialCode || '');
  const [found, setFound] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const check = async (code) => {
    const normalized = code.trim().toUpperCase();
    setInput(code);
    setCheckedCode(normalized);
    setError('');
    setFound(null);
    if (!normalized) return;
    setChecking(true);
    try {
      setFound(await lookupReferral(normalized));
    } catch (lookupError) {
      setError(lookupError.message || 'Could not check this code.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (initialCode) check(initialCode);
  }, []);

  return (
    <>
      <form
        className="code-layout"
        onSubmit={(e) => {
          e.preventDefault();
          void check(input);
        }}
      >
        <label htmlFor="referralInput">Referral Code *</label>
        <input className="code-input" id="referralInput" type="text" maxLength={64} placeholder="Enter your referral code" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} />
        <div className="actions" style={{ justifyContent: 'flex-start' }}>
          <button className="btn primary" type="submit">Check Booking Status</button>
          <button className="btn secondary" type="button" onClick={() => { setInput(''); setCheckedCode(null); }}>Clear</button>
        </div>
      </form>
      <div aria-live="polite">
        {checking && <p role="status">Checking referral code…</p>}
        {error && <p role="alert">{error}</p>}
        {!checking && !error && checkedCode && <StatusResult found={found} />}
      </div>
    </>
  );
}
