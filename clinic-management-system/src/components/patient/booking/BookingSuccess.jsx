import { useState } from 'react';
import { downloadFile } from '../../../utils/format';

/**
 * Shown after a booking is submitted: referral code, copy, download, view status.
 * Props: request, onViewStatus(code), onBookAgain
 */
export default function BookingSuccess({ request, onViewStatus, onBookAgain }) {
  const [copyFeedback, setCopyFeedback] = useState('');
  const code = request.externalRequestId;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyFeedback('Referral code copied.');
    } catch {
      setCopyFeedback('Please select and copy the referral code shown above.');
    }
  }

  function handleDownload() {
    const payload = { format: 'clinic-booking-request-v2', request };
    downloadFile(`clinic-booking-${code}.json`, JSON.stringify(payload, null, 2), 'application/json');
  }

  return (
    <section className="success-panel" aria-live="polite">
      <h3>Medical request submitted!</h3>
      <p>Your consultation request is <strong>Pending</strong> review. Save this referral code; you will need it to view your request status.</p>
      <div className="code-show">{code}</div>
      <p>Request date: <strong>{new Date(request.submittedAt).toLocaleString()}</strong></p>
      <div className="actions" style={{ justifyContent: 'flex-start' }}>
        <button type="button" className="btn success-btn" onClick={handleCopy}>Copy Referral Code</button>
        <button type="button" className="btn secondary" onClick={() => onViewStatus?.(code)}>View Booking Status</button>
        <button type="button" className="btn secondary" onClick={handleDownload}>Download Request File</button>
        <button type="button" className="btn secondary" onClick={onBookAgain}>Book Again</button>
      </div>
      <p className="hint" aria-live="polite">{copyFeedback}</p>
    </section>
  );
}
