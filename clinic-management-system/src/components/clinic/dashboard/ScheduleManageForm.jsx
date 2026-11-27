import { useState } from 'react';
import { cancelAppointment, saveSchedule } from '../../../services/clinicService';
import { formatTime, todayIso } from '../../../utils/format';
import { validDateTime } from '../../../utils/validation';
import RecordDialog from '../records/RecordDialog';

/**
 * Reschedule, complete or cancel a confirmed appointment.
 * Props: appointment (queue item), onCompleted(id), onCancelled(id)
 */
export default function ScheduleManageForm({ appointment, onCompleted, onCancelled }) {
  const [date, setDate] = useState(appointment.assignedDate || '');
  const [time, setTime] = useState(appointment.assignedTime || '');
  const [remarks, setRemarks] = useState(appointment.remarks || '');
  const [status, setStatus] = useState('');
  const [completing, setCompleting] = useState(false);

  async function handleSave() {
    const result = await saveSchedule(appointment.id, { date, time, remarks: remarks.trim() });
    if (!result.ok) return alert(result.error);
    setStatus('Schedule and remarks saved.');
  }

  function handleComplete() {
    if (!validDateTime(appointment.assignedDate, appointment.assignedTime))
      return alert('Set a valid consultation schedule before completing.');
    setCompleting(true);
  }

  async function handleCancel() {
    const reason = prompt('Reason for cancelling this confirmed appointment (required):');
    if (reason === null) return;
    if (!reason.trim()) return alert('A cancellation reason is required.');
    if (!confirm(`Cancel the confirmed appointment for ${appointment.name}? The time slot will become available.`)) return;
    const result = await cancelAppointment(appointment.id, reason);
    if (!result.ok) return alert(result.error);
    onCancelled?.(appointment.id);
  }

  return (
    <div className="concern">
      <h4>Consultation Scheduling</h4>
      <p>Assigned date: {appointment.assignedDate || 'Not set'}</p>
      <p>Assigned time: {formatTime(appointment.assignedTime)}</p>
      <p>Remarks: {appointment.remarks || 'No remarks'}</p>
      <div className="queue-details">
        <div>
          <label htmlFor="assignedDate">CONSULTATION DATE</label>
          <input type="date" id="assignedDate" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="assignedTime">CONSULTATION TIME</label>
          <input type="time" id="assignedTime" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <div>
          <label htmlFor="remarks">REMARKS / INSTRUCTIONS</label>
          <input type="text" id="remarks" maxLength={300} placeholder="e.g. Proceed to clinic" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </div>
      </div>
      <div className="actions">
        <button type="button" className="approve" onClick={handleSave}>Save Schedule &amp; Remarks</button>
        <button type="button" className="neutral" onClick={handleComplete}>Mark Completed</button>
        <button type="button" className="decline" onClick={handleCancel}>Cancel Appointment</button>
      </div>
      {status && <p className="notice" role="status">{status}</p>}
      <RecordDialog
        open={completing}
        mode="complete"
        appointment={appointment}
        onClose={() => setCompleting(false)}
        onSaved={() => onCompleted?.(appointment.id)}
      />
    </div>
  );
}
