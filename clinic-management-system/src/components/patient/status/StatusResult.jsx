import { friendlyDate, friendlyTime } from '../../../utils/format';

const Info = ({ label, value, full = false }) => (
  <div className={`info ${full ? 'full' : ''}`}>
    <label>{label}</label>
    <strong>{value}</strong>
  </div>
);

/** Result card for a referral code. Props: found — { record, status } or null (invalid code) */
export default function StatusResult({ found }) {
  if (!found) {
    return (
      <div className="status-result invalid" role="alert">
        <div className="status-head"><h3>Invalid Referral Code</h3></div>
        <p>The referral code is an invalid code. Please check the code and try again. A valid referral code is provided when you submit a booking request.</p>
      </div>
    );
  }

  const { record: r, status } = found;
  const accepted = status === 'Accepted';
  const pending = status === 'Pending';
  const message = pending
    ? 'Your booking request is currently undergoing review by clinic staff. Please check back later using your referral code. Your consultation date and time have not yet been assigned.'
    : accepted
      ? 'Your booking has been accepted and scheduled by the clinic. Please review the schedule and clinician’s remarks below.'
      : `This booking has a status of ${status}. Contact the clinic if you need further assistance.`;

  return (
    <article className="status-result">
      <div className="status-head">
        <h3>Booking Status</h3>
        <span className={`status-pill ${accepted ? 'accepted' : pending ? '' : 'other'}`}>{status}</span>
      </div>
      <p>{message}</p>
      <div className="status-info">
        <Info label="REFERRAL CODE" value={r.externalRequestId} />
        <Info label="APPLICANT TYPE" value={r.visitorType || 'Student'} />
      </div>
      {accepted && (
        <div className="status-info">
          <Info label="CONSULTATION DATE" value={friendlyDate(r.assignedDate)} />
          <Info label="CONSULTATION TIME" value={friendlyTime(r.assignedTime)} />
          <Info label="CLINICIAN'S REMARKS" value={r.remarks || 'No additional remarks provided.'} full />
        </div>
      )}
      {!accepted && !pending && r.remarks && (
        <div className="status-info">
          <Info label="CLINIC REMARKS" value={r.remarks} full />
        </div>
      )}
    </article>
  );
}
