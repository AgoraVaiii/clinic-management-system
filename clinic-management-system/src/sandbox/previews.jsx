/** Small wrappers that give stand-alone components sample data / state in the sandbox. */
import { useState } from 'react';
import { useClinicState } from '../services/clinicStore';
import { EMPTY_BOOKING } from '../constants/options';
import AboutTheForms from '../components/clinic/dashboard/AboutTheForms';
import StudentHistory from '../components/clinic/dashboard/StudentHistory';
import VisitTable from '../components/clinic/logs/VisitTable';
import ViewNav from '../components/clinic/layout/ViewNav';
import ApplicantTypeSelector from '../components/patient/booking/ApplicantTypeSelector';
import BookingSuccess from '../components/patient/booking/BookingSuccess';


export function CardPreview({ Card, list }) {
  const state = useClinicState();
  const [active, setActive] = useState(false);
  const item = state[list][0];
  if (!item) return <p className="empty">No records available to preview.</p>;
  return (
    <div style={{ maxWidth: 280 }}>
      <Card item={item} active={active} onSelect={() => setActive((a) => !a)} />
      <p className="notice">Click the card to toggle its active style. Uses the first item in "{list}".</p>
    </div>
  );
}

export function AboutTheFormsPreview() {
  const { requests } = useClinicState();
  return <AboutTheForms defaultSelection={requests[0] ? { id: requests[0].id, type: 'request' } : null} />;
}

export function StudentHistoryPreview() {
  const { requests } = useClinicState();
  return <StudentHistory student={requests[0] || null} />;
}

export function DialogPreview({ label, render }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="approve" onClick={() => setOpen(true)}>{label}</button>
      {render({ open, onClose: () => setOpen(false) })}
    </>
  );
}

export function VisitTablePreview() {
  const { medicalRecords } = useClinicState();
  return <VisitTable rows={medicalRecords.slice(0, 5)} />;
}

export function BookingSuccessPreview() {
  const state = useClinicState();
  const request = [...state.requests, ...state.queue, ...state.consultations]
    .find((item) => item.externalRequestId && item.name);
  if (!request) return <p className="empty">No submitted booking available to preview.</p>;
  return <BookingSuccess request={request} onViewStatus={(code) => alert(code)} />;
}

export function ViewNavPreview() {
  const [view, setView] = useState('dashboard');
  return <ViewNav active={view} onChange={setView} />;
}

export function FieldsPreview({ Fields }) {
  const [values, setValues] = useState(EMPTY_BOOKING);
  return <Fields values={values} setField={(name, value) => setValues((v) => ({ ...v, [name]: value }))} />;
}

export function ApplicantTypePreview() {
  const [type, setType] = useState('Student');
  return <ApplicantTypeSelector value={type} onChange={setType} />;
}
