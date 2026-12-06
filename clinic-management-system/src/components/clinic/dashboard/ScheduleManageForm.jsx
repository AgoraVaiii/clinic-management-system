import { useState } from 'react';
import { cancelAppointment, saveSchedule } from '../../../services/clinicService';
import RecordDialog from '../records/RecordDialog';

/**
 * Record a consultation or remove an accepted request.
 * Props: appointment (queue item), onCompleted(id), onCancelled(id)
 */
export default function ScheduleManageForm({ appointment, onCompleted, onCancelled, isDatabase = false, onDataChanged }) {
  const [completing, setCompleting] = useState(false);
  const [date, setDate] = useState(appointment.assignedDate || '');
  const [time, setTime] = useState(appointment.assignedTime || '');
  const [saved, setSaved] = useState(Boolean(appointment.assignedDate && appointment.assignedTime));
  const handleComplete = () => setCompleting(true);

  async function handleSchedule() {
    const result = await saveSchedule(appointment.id, { date, time, remarks: appointment.remarks });
    if (!result.ok) return alert(result.error);
    setSaved(true);
    await onDataChanged?.();
    alert('Appointment time saved. You can now record the clinician intake.');
  }

  async function handleCancel() {
    const reason = prompt('Reason for removing this patient from accepted requests (required):');
    if (reason === null) return;
    if (!reason.trim()) return alert('A cancellation reason is required.');
    if (!confirm(`Remove ${appointment.name} from accepted requests?`)) return;
    const result = await cancelAppointment(appointment.id, reason);
    if (!result.ok) return alert(result.error);
    onCancelled?.(appointment.id);
  }

  return (
    <div className="concern">
      <h4>Accepted Requests</h4>
      <p>Remarks: {appointment.remarks || 'No remarks'}</p>
      {isDatabase && <div className="record-form-grid">
        <label>Appointment date <input type="date" value={date} onChange={(event) => { setDate(event.target.value); setSaved(false); }} required /></label>
        <label>Appointment time <input type="time" value={time} onChange={(event) => { setTime(event.target.value); setSaved(false); }} required /></label>
        <button type="button" className="approve" onClick={handleSchedule}>Save appointment time</button>
      </div>}
      <div className="actions">
        <button type="button" className="neutral" disabled={isDatabase && !saved} onClick={handleComplete}>Record Consultation / Intake</button>
        <button type="button" className="decline" onClick={handleCancel}>Remove from Accepted Requests</button>
      </div>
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
