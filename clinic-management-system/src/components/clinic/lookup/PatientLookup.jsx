import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { getStudentRecords } from '../../../services/clinicService';
import VisitTable from '../logs/VisitTable';
import RecordDialog from '../records/RecordDialog';
import ProfileDialog from './ProfileDialog';
import { PROFILE_FIELDS } from '../../../constants/options';

/** "Patient Lookup" view: find a patient by ID or surname and see their full record. */
export default function PatientLookup() {
  const state = useClinicState();
  const [search, setSearch] = useState('');
  const [pickedId, setPickedId] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [addingVisit, setAddingVisit] = useState(false);

  const q = search.trim().toLowerCase();
  const matches = q
    ? state.students.filter((s) => [s.studentId, s.name].some((v) => String(v || '').toLowerCase().includes(q)))
    : [];
  // An exact ID match opens the record automatically.
  const exact = matches.find((s) => s.studentId.toLowerCase() === q);
  const activeId = exact ? exact.studentId : pickedId;
  const patient = matches.find((s) => s.studentId === activeId);

  return (
    <section className="view">
      <section className="panel">
        <div className="panel-title">PATIENT LOOKUP</div>
        <div className="records-filters">
          <input type="search" placeholder="Enter patient ID or surname" aria-label="Patient ID or surname" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <p className="notice">Enter an exact ID to open the individual medical record automatically, or select a matching patient.</p>
        <div className="lookup-grid">
          <div className="lookup-matches">
            {matches.length ? (
              matches.map((s) => (
                <button type="button" key={s.studentId} className={`student-card ${s.studentId === activeId ? 'active' : ''}`} onClick={() => setPickedId(s.studentId)}>
                  <h3>{s.name}</h3>
                  <p>{s.studentId} | {s.course}</p>
                </button>
              ))
            ) : (
              <div className="empty">{q ? 'No matching patients.' : 'Enter an ID or surname.'}</div>
            )}
          </div>
          <div aria-live="polite">
            {patient ? (
              <>
                <div className="info-grid">
                  {Object.entries({ Name: patient.name, 'Patient ID': patient.studentId, Program: patient.course, Year: patient.year, Classification: patient.classification }).map(([label, value]) => (
                    <div className="info-item" key={label}><label>{label}</label><p>{value || 'Not recorded'}</p></div>
                  ))}
                </div>
                <h3 className="history-heading">Medical history &amp; allergies</h3>
                <div className="info-grid">
                  {Object.entries(PROFILE_FIELDS).map(([key, label]) => (
                    <div className="info-item" key={key}><label>{label}</label><p>{patient.profile?.[key] || 'Not recorded'}</p></div>
                  ))}
                </div>
                <h3 className="history-heading">Dental records</h3>
                {state.dentalRecords?.filter((record) => record.studentId === patient.studentId).length ? (
                  state.dentalRecords.filter((record) => record.studentId === patient.studentId).map((record) => (
                    <div className="dental-record-card" key={record.id}>
                      <strong>{record.date} {record.time}</strong>
                      <p><b>Odontogram:</b> {record.odontogram?.join(', ') || 'No teeth marked'}</p>
                      <div className="dental-record-teeth">
                        {record.teeth?.map((tooth) => (
                          <p key={tooth.number}><b>Tooth {tooth.number}:</b> {tooth.remark || 'No remarks'}</p>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty">No dental records found.</div>
                )}
                <div className="actions">
                  <button type="button" className="approve" onClick={() => setEditingProfile(true)}>Edit medical history</button>
                  <button type="button" className="neutral" onClick={() => setAddingVisit(true)}>Add visit</button>
                </div>
                <h3 className="history-heading">Individual medical visit history</h3>
                <VisitTable rows={getStudentRecords(state, patient.studentId)} />
              </>
            ) : (
              <div className="empty">Select a patient to see their individual record.</div>
            )}
          </div>
        </div>
      </section>
      <ProfileDialog open={editingProfile} patient={patient} onClose={() => setEditingProfile(false)} />
      <RecordDialog
        open={addingVisit && !!patient}
        mode="create"
        prefill={patient ? { studentId: patient.studentId, name: patient.name, course: patient.course, year: patient.year } : undefined}
        onClose={() => setAddingVisit(false)}
      />
    </section>
  );
}
