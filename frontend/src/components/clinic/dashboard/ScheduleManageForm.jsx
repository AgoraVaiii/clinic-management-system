import { useState } from 'react';
import { cancelAppointment } from '../../../services/clinicService';
import RecordDialog from '../records/RecordDialog';

/**
 * Record a consultation or remove an accepted request.
 * Props: appointment (queue item), onCompleted(id), onCancelled(id)
 */
export default function ScheduleManageForm({ appointment, onCompleted, onCancelled }) {
  const [completing, setCompleting] = useState(false);
  const handleComplete = () => setCompleting(true);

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
      <div className="actions">
        <button type="button" className="neutral" onClick={handleComplete}>Record Consultation</button>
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
