import { useState } from 'react';
import { cancelAppointment } from '../../../services/clinicService';
import RecordDialog from '../records/RecordDialog';

/**
 * Complete or remove a student from the confirmed clinic queue.
 * Props: appointment (queue item), onCompleted(id), onCancelled(id)
 */
export default function ScheduleManageForm({ appointment, onCompleted, onCancelled }) {
  const [completing, setCompleting] = useState(false);
  const handleComplete = () => setCompleting(true);

  async function handleCancel() {
    const reason = prompt('Reason for removing this student from the queue (required):');
    if (reason === null) return;
    if (!reason.trim()) return alert('A cancellation reason is required.');
    if (!confirm(`Remove ${appointment.name} from the clinic queue?`)) return;
    const result = await cancelAppointment(appointment.id, reason);
    if (!result.ok) return alert(result.error);
    onCancelled?.(appointment.id);
  }

  return (
    <div className="concern">
      <h4>Consultation Queue</h4>
      <p>Remarks: {appointment.remarks || 'No remarks'}</p>
      <div className="actions">
        <button type="button" className="neutral" onClick={handleComplete}>Mark Completed</button>
        <button type="button" className="decline" onClick={handleCancel}>Remove from Queue</button>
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
