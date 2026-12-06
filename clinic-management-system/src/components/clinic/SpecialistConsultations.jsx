import { useEffect, useState } from 'react';
import { useClinicState } from '../../services/clinicStore';
import useControllableState from '../../hooks/useControllableState';
import RecordDialog from './records/RecordDialog';
import { getDemoSpecialistQueue } from '../../services/clinicService';

const Info = ({ label, value }) => (
  <div className="info-item">
    <label>{label}</label>
    <p>{value || 'Not recorded'}</p>
  </div>
);

export default function SpecialistConsultations({
  role,
  providerName,
  selectedId,
  onSelect,
  search: searchValue,
  onSearchChange,
  onOpenDental,
  onOpenPatientRecords,
  onQueueChanged,
}) {
  const state = useClinicState();
  const [search, setSearch] = useControllableState(searchValue, onSearchChange, '');
  const [completing, setCompleting] = useState(false);
  const [databaseItems, setDatabaseItems] = useState(null);
  const [queueError, setQueueError] = useState('');
  const isDentist = role === 'dentist';
  const awaitingStatus = isDentist ? 'Awaiting dentist' : 'Awaiting doctor';
  const panelTitle = isDentist ? 'DENTAL CONSULTATIONS' : 'MEDICAL CONSULTATIONS';
  const query = search.trim().toLowerCase();
  const refreshQueue = async () => {
    const result = await getDemoSpecialistQueue(isDentist ? 'DENTIST' : 'DOCTOR');
    if (result.ok) { setDatabaseItems(result.consultations || []); setQueueError(''); }
    else setQueueError(result.error);
  };
  useEffect(() => { void refreshQueue(); }, [role]);
  const consultations = (databaseItems ?? state.consultations).filter((item) =>
    item.status === awaitingStatus &&
    (!query || [item.name, item.studentId, item.serviceType].some((value) =>
      String(value || '').toLowerCase().includes(query),
    )),
  );
  const selected = consultations.find((item) => item.id === selectedId);
  const record = selected && databaseItems
    ? selected
    : selected
    ? state.medicalRecords.find((item) => String(item.id) === String(selected.recordId))
    : null;

  return (
    <section className="view">
      <main className="dashboard specialist-dashboard">
        <section className="panel" aria-label={isDentist ? 'Pending dental consultations' : 'Pending medical consultations'}>
          <div className="panel-title">
            <span>{panelTitle} <span className="count">({consultations.length})</span></span>
          </div>
          <p className="notice" role="status">{databaseItems ? 'Showing fictional specialist visits from Spring Boot and Supabase.' : queueError || 'Loading specialist queue…'}</p>
          <input
            className="specialist-search"
            type="search"
            aria-label={`Search ${isDentist ? 'dental' : 'medical'} consultations`}
            placeholder="Search patient name or ID"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="specialist-list">
            {consultations.length ? consultations.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`student-card ${selectedId === item.id ? 'active' : ''}`}
                aria-pressed={selectedId === item.id}
                onClick={() => onSelect(item.id)}
              >
                <h3>{item.name}</h3>
                <p>{item.studentId} · {item.serviceType || 'Clinic consultation'}</p>
                <span className="status confirmed">Awaiting {isDentist ? 'dentist' : 'doctor'}</span>
              </button>
            )) : (
              <div className="empty">No consultations are waiting for you.</div>
            )}
          </div>
        </section>
        <section className="panel" aria-label="Selected consultation">
          <div className="panel-title">CONSULTATION DETAILS</div>
          {selected ? (
            <>
              <div className="info-grid">
                <Info label="PATIENT NAME" value={selected.name} />
                <Info label="PATIENT ID" value={selected.studentId} />
                <Info label="PROGRAM" value={selected.course} />
                <Info label="YEAR LEVEL" value={selected.year} />
                <Info label="SERVICE REQUESTED" value={selected.serviceType} />
                <Info label="PURPOSE" value={record?.purpose || selected.concern} />
                <Info label="DATE OF CONSULTATION" value={record?.date} />
                <Info label="TIME OF CONSULTATION" value={record?.time} />
                <Info label="BLOOD PRESSURE" value={record?.bp} />
                <Info label="PULSE RATE (BPM)" value={record?.pr} />
                <Info label="RESPIRATORY RATE (BREATHS/MIN)" value={record?.rr} />
                <Info label="BODY TEMPERATURE (°C)" value={record?.temperature} />
                <Info label="HEIGHT" value={record?.height} />
                <Info label="WEIGHT" value={record?.weight} />
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="neutral"
                  disabled={!record}
                  onClick={() => onOpenPatientRecords?.(selected)}
                >
                  View Patient Records
                </button>
                {isDentist ? (
                  <button
                    type="button"
                    className="approve"
                    disabled={!record}
                    onClick={() => onOpenDental(selected)}
                  >
                    Open Dental Examination
                  </button>
                ) : (
                  <button
                    type="button"
                    className="approve"
                    disabled={!record}
                    onClick={() => setCompleting(true)}
                  >
                    Record Consultation
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="empty">Select a consultation to view the patient&apos;s details.</div>
          )}
        </section>
      </main>
      {!isDentist && (
        <RecordDialog
          open={completing && !!selected && !!record}
          mode="doctor"
          appointment={selected}
          record={record}
          providerName={providerName}
          onClose={() => setCompleting(false)}
          onSaved={async () => {
            setCompleting(false);
            onSelect(null);
            await refreshQueue();
            await onQueueChanged?.();
          }}
        />
      )}
    </section>
  );
}
