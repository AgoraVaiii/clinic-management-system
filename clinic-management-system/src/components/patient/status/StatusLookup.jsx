import { useEffect, useRef, useState } from 'react';
import { lookupReferral } from '../../../services/clinicService';
import StatusResult from './StatusResult';

/**
 * Referral code form + result. Asks the public status endpoint each time a code is checked.
 * Props: initialCode (optional) — checks this code immediately.
 */
export default function StatusLookup({ initialCode = '' }) {
  const [input, setInput] = useState(initialCode);
  // { found } after a lookup, { error } if the API could not be reached, null before any check.
  const [outcome, setOutcome] = useState(null);
  const latest = useRef(0);

  const runLookup = async (code) => {
    const lookup = ++latest.current;
    const result = await lookupReferral(code);
    if (lookup !== latest.current) return;
    setOutcome(result.ok ? { found: result.found } : { error: result.error });
  };

  // The panel is re-mounted (keyed) for each new initial code, so this runs once per code.
  useEffect(() => {
    if (initialCode) void runLookup(initialCode);
  }, [initialCode]);

  return (
    <>
      <form
        className="code-layout"
        onSubmit={(e) => {
          e.preventDefault();
          void runLookup(input);
        }}
      >
        <label htmlFor="referralInput">Referral Code *</label>
        <input className="code-input" id="referralInput" type="text" maxLength={64} placeholder="Enter your referral code" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} />
        <div className="actions" style={{ justifyContent: 'flex-start' }}>
          <button className="btn primary" type="submit">Check Booking Status</button>
          <button className="btn secondary" type="button" onClick={() => { latest.current += 1; setInput(''); setOutcome(null); }}>Clear</button>
        </div>
      </form>
      <div aria-live="polite">
        {outcome?.error && <p className="status-result invalid" role="alert">{outcome.error}</p>}
        {outcome && !outcome.error && <StatusResult found={outcome.found} />}
      </div>
    </>
  );
}
