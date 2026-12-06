import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { findDashboardItem, getStudentRecords } from '../../../services/clinicService';
import { formatSubmittedAt } from '../../../utils/format';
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
 * Details and actions for the selected patient request or queue entry.
 *
 * Props (all optional):
 *  - selection: { id, type: 'request' | 'queue' } or null. Omit it to let the panel keep its own.
 *  - onSelectionChange(nextSelection)
 *  - defaultSelection: starting selection when used on its own
 */
export default function AboutTheForms({ selection, onSelectionChange, defaultSelection = null, onOpenPatientRecords, selectedItem, onDataChanged }) {
  const state = useClinicState();
  const [current, setCurrent] = useControllableState(selection, onSelectionChange, defaultSelection);
  const [notice, setNotice] = useState('Select a patient request or queue entry to view the submitted details.');
  const patientRequest = selectedItem !== undefined ? selectedItem : findDashboardItem(state, current);
  const visitorType = patientRequest?.visitorType || 'Student';
  const hasPatientRecords = patientRequest
    ? getStudentRecords(state, patientRequest.studentId).length > 0
    : false;

  const clear = (message) => {
    setNotice(message);
    setCurrent(null);
  };

  let body;
  if (!patientRequest) {
    body = <div className="empty">{notice}</div>;
  } else {
    const isRequest = current.type === 'request';
    body = (
      <>
        <div className="info-grid">
          <Info label="PATIENT NAME" value={patientRequest.name} />
          <Info label="PATIENT ID" value={patientRequest.studentId} />
          <Info label="APPLICANT TYPE" value={visitorType} />
          {visitorType === 'Student' && (
            <>
              <Info label="COURSE / PROGRAM" value={patientRequest.course} />
              <Info label="YEAR LEVEL" value={patientRequest.year} />
            </>
          )}
          {visitorType === 'Faculty' && (patientRequest.department || patientRequest.course) && (
            <Info label="DEPARTMENT / OFFICE" value={patientRequest.department || patientRequest.course} />
          )}
          {visitorType === 'Guest' && patientRequest.guestRelation && (
            <Info label="RELATIONSHIP TO SCHOOL" value={patientRequest.guestRelation} />
          )}
          {patientRequest.serviceType && <Info label="SERVICE REQUESTED" value={patientRequest.serviceType} />}
          {isRequest ? (
            <Info label="REQUEST SUBMITTED" value={formatSubmittedAt(patientRequest.submittedAt)} />
          ) : <Info label="QUEUE STATUS" value="Waiting for consultation" />}
        </div>
        <div className="concern">
          <h4>Reason for Visit</h4>
          <p>{patientRequest.concern}</p>
          <h4 style={{ marginTop: 13 }}>Additional Details</h4>
          <p>{patientRequest.details || 'No additional details provided.'}</p>
        </div>
        <PreConsultationSummary request={patientRequest} />
        {isRequest ? (
          <ScheduleAssignForm
            key={patientRequest.id}
            request={patientRequest}
            onConfirmed={async (id) => {
              await onDataChanged?.();
              setCurrent({ id, type: 'queue' });
            }}
            onDeclined={async () => {
              await onDataChanged?.();
              clear('Request declined and saved with its status.');
            }}
          />
        ) : selectedItem !== undefined ? (
          <ScheduleManageForm
            key={patientRequest.id}
            appointment={patientRequest}
            isDatabase
            onDataChanged={onDataChanged}
            onCompleted={async () => { await onDataChanged?.(); clear('Intake saved and routed to the correct specialist.'); }}
            onCancelled={async () => { await onDataChanged?.(); clear('Accepted request cancelled and saved.'); }}
          />
        ) : (
          <ScheduleManageForm
            key={patientRequest.id}
            appointment={patientRequest}
            onCompleted={() => clear('Consultation recorded and sent to the appropriate provider.')}
            onCancelled={() => clear('Request removed from the clinic queue.')}
          />
        )}
      </>
    );
  }

  return (
    <section className="panel" aria-label="Request and queue details">
      <div className="panel-title">
        <span>REQUEST DETAILS</span>
        <button
          type="button"
          className="neutral"
          disabled={!hasPatientRecords}
          onClick={() => onOpenPatientRecords?.(patientRequest)}
        >
          View Patient Records
        </button>
      </div>
      <div className="section-content">{body}</div>
    </section>
  );
}
