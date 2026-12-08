import { useState } from 'react';

/**
 * Shown after a booking is submitted: referral code, copy, and view status.
 * Props: request, onViewStatus(code)
 */
export default function BookingSuccess({ request, onViewStatus }) {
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

  return (
    <section className="success-panel" aria-live="polite">
      <h3>Medical request submitted!</h3>
      <p>Your consultation request is <strong>Pending</strong> review. Save this referral code; you will need it to view your request status.</p>
      <div className="code-show">{code}</div>
      {request.patientIdentifier && (
        <>
          <p>Permanent patient ID:</p>
          <div className="code-show">{request.patientIdentifier}</div>
          <p className="hint">Retain this guest ID for future visits and returning guest bookings.</p>
        </>
      )}
      <p>Request date: <strong>{new Date(request.submittedAt).toLocaleString()}</strong></p>
      <div className="actions" style={{ justifyContent: 'flex-start' }}>
        <button type="button" className="btn success-btn" onClick={handleCopy}>Copy Referral Code</button>
        <button type="button" className="btn secondary" onClick={() => onViewStatus?.(code)}>View Booking Status</button>
      </div>
      <p className="hint" aria-live="polite">{copyFeedback}</p>
    </section>
  );
}
