import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { findDashboardItem } from '../../../services/clinicService';
import { formatSubmittedAt, formatTime } from '../../../utils/format';
import useControllableState from '../../../hooks/useControllableState';
import ScheduleAssignForm from './ScheduleAssignForm';
import ScheduleManageForm from './ScheduleManageForm';
import PreConsultationSummary from './PreConsultationSummary';

const Info = ({ label, value }) => (
  <div className="info-item">
    <label>{label}</label>
    <p>{value}</p>
  </div>
);

/**
 * "ABOUT THE FORMS" panel: details of the selected request or appointment, plus actions.
 *
 * Props (all optional):
 *  - selection: { id, type: 'request' | 'queue' } or null. Omit it to let the panel keep its own.
 *  - onSelectionChange(nextSelection)
 *  - defaultSelection: starting selection when used on its own
 */
export default function AboutTheForms({ selection, onSelectionChange, defaultSelection = null }) {
  const state = useClinicState();
  const [current, setCurrent] = useControllableState(selection, onSelectionChange, defaultSelection);
  const [notice, setNotice] = useState('Select a student request to view the submitted information.');
  const student = findDashboardItem(state, current);

  const clear = (message) => {
    setNotice(message);
    setCurrent(null);
  };

  let body;
  if (!student) {
    body = <div className="empty">{notice}</div>;
  } else {
    const isRequest = current.type === 'request';
    body = (
      <>
        <div className="info-grid">
          <Info label="STUDENT NAME" value={student.name} />
          <Info label="STUDENT ID" value={student.studentId} />
          <Info label="COURSE / DEPARTMENT" value={student.course} />
          <Info label="YEAR LEVEL" value={student.year} />
          <Info label="CLASSIFICATION" value={student.classification || 'Not specified'} />
          {student.visitorType && <Info label="APPLICANT TYPE" value={student.visitorType} />}
          {student.serviceType && <Info label="SERVICE REQUESTED" value={student.serviceType} />}
          {isRequest ? (
            <Info label="REQUEST SUBMITTED" value={formatSubmittedAt(student.submittedAt)} />
          ) : (
            <>
              <Info label="APPOINTMENT DATE" value={student.assignedDate || 'Not set'} />
              <Info label="APPOINTMENT TIME" value={formatTime(student.assignedTime)} />
            </>
          )}
        </div>
        <div className="concern">
          <h4>Nature of Concern</h4>
          <p>{student.concern}</p>
          <h4 style={{ marginTop: 13 }}>Additional Details</h4>
          <p>{student.details || 'No additional details provided.'}</p>
        </div>
        <PreConsultationSummary request={student} />
        {isRequest ? (
          <ScheduleAssignForm
            key={student.id}
            request={student}
            onConfirmed={(id) => setCurrent({ id, type: 'queue' })}
            onDeclined={() => clear('Request declined and saved in Consultation History.')}
          />
        ) : (
          <ScheduleManageForm
            key={student.id}
            appointment={student}
            onCompleted={() => clear('Consultation completed and examination record saved together.')}
            onCancelled={() => clear('Appointment cancelled. The schedule is now available.')}
          />
        )}
      </>
    );
  }

  return (
    <section className="panel">
      <div className="panel-title">ABOUT THE FORMS</div>
      <div className="section-content">{body}</div>
    </section>
  );
}
