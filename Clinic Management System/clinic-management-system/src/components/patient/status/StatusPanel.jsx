import StatusLookup from './StatusLookup';

/** "View Your Booking Status" page. Props: onBack, initialCode */
export default function StatusPanel({ onBack, initialCode = '' }) {
  return (
    <section className="viewing-panel" aria-labelledby="viewingTitle">
      {onBack && <button type="button" className="back" onClick={onBack}>← Back to choices</button>}
      <h2 id="viewingTitle">View Your Booking Status</h2>
      <p className="subtitle">
        Enter the referral code provided after your booking request to check whether it is still pending or has been
        accepted by the clinic.
      </p>
      <StatusLookup initialCode={initialCode} />
    </section>
  );
}
