import { useState } from 'react';
import { confirmRequest, declineRequest } from '../../../services/clinicService';
import { todayIso } from '../../../utils/format';

/**
 * Assign a date/time to a pending request (confirm) or decline it.
 * Props: request, onConfirmed(id), onDeclined(id)
 */
export default function ScheduleAssignForm({ request, onConfirmed, onDeclined }) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [remarks, setRemarks] = useState('Please arrive 10 minutes early.');

  async function handleConfirm() {
    const result = await confirmRequest(request.id, { date, time, remarks: remarks.trim() });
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
      <h4>Assign Consultation Schedule</h4>
      <p>The student has submitted a request without choosing an appointment slot. Select an available date and time to confirm the appointment.</p>
      <div className="queue-details">
        <div>
          <label htmlFor="requestAssignedDate">CONSULTATION DATE *</label>
          <input type="date" id="requestAssignedDate" min={todayIso()} required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="requestAssignedTime">CONSULTATION TIME *</label>
          <input type="time" id="requestAssignedTime" required value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <div>
          <label htmlFor="requestRemarks">REMARKS / INSTRUCTIONS</label>
          <input type="text" id="requestRemarks" maxLength={300} placeholder="e.g. Please arrive 10 minutes early" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </div>
      </div>
      <div className="actions">
        <button type="button" className="approve" onClick={handleConfirm}>Assign Schedule &amp; Confirm</button>
        <button type="button" className="decline" onClick={handleDecline}>Decline Request</button>
      </div>
    </div>
  );
}
