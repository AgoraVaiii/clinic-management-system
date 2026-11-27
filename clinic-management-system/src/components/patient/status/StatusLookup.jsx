import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { lookupReferral, DEMO_CODES } from '../../../services/clinicService';
import StatusResult from './StatusResult';

/**
 * Referral code form + result. The result updates live when the clinic confirms the request.
 * Props: initialCode (optional) — checks this code immediately.
 */
export default function StatusLookup({ initialCode = '' }) {
  useClinicState(); // subscribe so the result refreshes when clinic data changes
  const [input, setInput] = useState(initialCode);
  const [checkedCode, setCheckedCode] = useState(initialCode || null);

  const check = (code) => {
    setInput(code);
    setCheckedCode(code.trim().toUpperCase());
  };

  return (
    <>
      <form
        className="code-layout"
        onSubmit={(e) => {
          e.preventDefault();
          check(input);
        }}
      >
        <label htmlFor="referralInput">Referral Code *</label>
        <input className="code-input" id="referralInput" type="text" maxLength={64} placeholder="Enter your referral code" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} />
        <div className="actions" style={{ justifyContent: 'flex-start' }}>
          <button className="btn primary" type="submit">Check Booking Status</button>
          <button className="btn secondary" type="button" onClick={() => { setInput(''); setCheckedCode(null); }}>Clear</button>
        </div>
      </form>
      <div className="demo">
        <div className="demo-label">Demo referral codes · Click to try a status:</div>
        <button type="button" onClick={() => check(DEMO_CODES.pending)}>{DEMO_CODES.pending} · Pending</button>
        <button type="button" onClick={() => check(DEMO_CODES.accepted)}>{DEMO_CODES.accepted} · Accepted</button>
      </div>
      <div aria-live="polite">{checkedCode !== null && <StatusResult found={lookupReferral(checkedCode)} />}</div>
    </>
  );
}
