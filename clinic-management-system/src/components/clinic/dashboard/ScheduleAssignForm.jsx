import { useState } from 'react';
import { confirmRequest, declineRequest } from '../../../services/clinicService';
/**
 * Assign a date/time to a pending request (confirm) or decline it.
 * Props: request, onConfirmed(id), onDeclined(id)
 */
export default function ScheduleAssignForm({ request, onConfirmed, onDeclined }) {
  const [remarks, setRemarks] = useState('Please arrive 10 minutes early.');

  async function handleConfirm() {
    const result = await confirmRequest(request.id, { remarks: remarks.trim() });
    if (!result.ok) return alert(result.error);
    onConfirmed?.(request.id);
  }

  async function handleDecline() {
    const reason = prompt('Enter a reason for declining this request (required):');
    if (reason === null) return;
    if (!reason.trim()) return alert('A decline reason is required.');
    if (!confirm('Decline this consultation request?')) return;
    const result = await declineRequest(request.id, reason);
    if (!result.ok) return alert(result.error);
    onDeclined?.(request.id);
  }

  return (
    <div className="concern">
      <h4>Accept Consultation Request</h4>
      <p>The student has submitted a request. Accept it to add the student to the clinic queue.</p>
      <div className="queue-details">
        <div>
          <label htmlFor="requestRemarks">REMARKS / INSTRUCTIONS</label>
          <input type="text" id="requestRemarks" maxLength={300} placeholder="e.g. Please arrive 10 minutes early" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </div>
      </div>
      <div className="actions">
        <button type="button" className="approve" onClick={handleConfirm}>Accept Request</button>
        <button type="button" className="decline" onClick={handleDecline}>Decline Request</button>
      </div>
    </div>
  );
}
