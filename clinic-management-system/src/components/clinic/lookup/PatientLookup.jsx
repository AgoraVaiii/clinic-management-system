import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { deletePatientRecord, getStudentRecords } from '../../../services/clinicService';
import RecordDialog from '../records/RecordDialog';
import ProfileDialog from './ProfileDialog';
import { PROFILE_FIELDS } from '../../../constants/options';
import jawImage from '../../../assets/dental-jaw.png';
import { DENTAL_TEETH, dentalTypeForTooth } from '../../../constants/dental';
import Modal from '../../common/Modal';

/** "Patient Lookup" view: find a patient by ID or surname and see their full record. */
export default function PatientLookup() {
  const state = useClinicState();
  const [search, setSearch] = useState('');
  const [pickedId, setPickedId] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [addingVisit, setAddingVisit] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [studentRecordOpen, setStudentRecordOpen] = useState(false);
  const [dentalOpen, setDentalOpen] = useState(false);
  const [selectedDentalId, setSelectedDentalId] = useState(null);

  const q = search.trim().toLowerCase();
  const matches = q
    ? state.students.filter((s) => [s.studentId, s.name].some((v) => String(v || '').toLowerCase().includes(q)))
    : [];
  // An exact ID match opens the record automatically.
  const exact = matches.find((s) => s.studentId.toLowerCase() === q);
  const activeId = exact ? exact.studentId : pickedId;
  const patient = matches.find((s) => s.studentId === activeId);
  const patientRecords = patient ? getStudentRecords(state, patient.studentId) : [];
  const latestVisitWithHeight = patientRecords.find((record) => record.height);
  const latestVisitWithWeight = patientRecords.find((record) => record.weight);
  const dentalRecords = patient
    ? (state.dentalRecords || []).filter((record) => record.studentId === patient.studentId)
    : [];
  const selectedDentalRecord = dentalRecords.find((record) => record.id === selectedDentalId);
  const profileValue = (key) => {
    const value = patient.profile?.[key];
    const hasProfileValue = value && String(value).trim().toLowerCase() !== 'not recorded';
    if (key === 'height' && !hasProfileValue) return latestVisitWithHeight?.height || 'Not recorded';
    if (key === 'weight' && !hasProfileValue) return latestVisitWithWeight?.weight || 'Not recorded';
    if (key === 'emergencyRelation' &&
        String(value || '').trim().toLowerCase() === String(patient.profile?.emergencyName || '').trim().toLowerCase())
      return 'Not recorded';
    return value || 'Not recorded';
  };

  const openDentalRecords = () => {
    setDentalOpen(true);
    setSelectedDentalId(dentalRecords[0]?.id || null);
  };

  const selectPatient = (studentId) => {
    setPickedId(studentId);
    setStudentRecordOpen(false);
    setDeleteOpen(false);
    setDeleteError('');
    setDentalOpen(false);
    setSelectedDentalId(null);
  };

  const confirmDelete = async () => {
    const result = await deletePatientRecord(patient.studentId);
    if (!result.ok) {
      setDeleteError(result.error);
      return;
    }

    setDeleteOpen(false);
    setDeleteError('');
    setPickedId(null);
    setSearch('');
    setStudentRecordOpen(false);
    setDentalOpen(false);
    setSelectedDentalId(null);
  };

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
                    <button type="button" key={s.studentId} className={`student-card ${s.studentId === activeId ? 'active' : ''}`} onClick={() => selectPatient(s.studentId)}>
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
                      {Object.entries({ Name: patient.name, 'Patient ID': patient.studentId, Program: patient.course, Year: patient.year }).map(([label, value]) => (
                        <div className="info-item" key={label}><label>{label}</label><p>{value || 'Not recorded'}</p></div>
                      ))}
                    </div>
                    <h3 className="history-heading">MEDICAL RECORDS</h3>
                    <div className="info-grid">
                      {Object.entries(PROFILE_FIELDS).filter(([key]) => key !== 'courseYear' && !key.startsWith('emergency')).map(([key, label]) => (
                        <div className="info-item" key={key}><label>{label}</label><p>{profileValue(key)}</p></div>
                      ))}
                    </div>
                    <h3 className="history-heading">EMERGENCY CONTACT PERSON</h3>
                    <div className="info-grid">
                      {Object.entries(PROFILE_FIELDS).filter(([key]) => key.startsWith('emergency')).map(([key, label]) => (
                        <div className="info-item" key={key}><label>{label}</label><p>{profileValue(key)}</p></div>
                      ))}
                    </div>
                    <h3 className="history-heading">Dental Records</h3>
                    {dentalRecords.length ? (
                      <button type="button" className="approve dental-open-button" onClick={openDentalRecords}>
                        Open Dental Records
                      </button>
                    ) : (
                      <div className="empty">No dental records found.</div>
                    )}
                    <div className="actions">
                      <button type="button" className="approve" onClick={() => setEditingProfile(true)}>Edit medical history</button>
                      <button type="button" className="neutral" onClick={() => setAddingVisit(true)}>Add visit</button>
                      <button type="button" className="decline" onClick={() => { setDeleteError(''); setDeleteOpen(true); }}>Delete record</button>
                    </div>
                    <div className="history-heading visit-history-heading">
                      <h3>Individual medical visit history</h3>
                      <button type="button" className="neutral" onClick={() => setStudentRecordOpen((open) => !open)}>
                        {studentRecordOpen ? 'View visit history' : 'View student record'}
                      </button>
                    </div>
                    <div className="records-table-wrap visit-history-inline">
                      <table className="records-table visit-history-table">
                        <thead>
                          {studentRecordOpen ? (
                            <>
                              <tr>
                                <th rowSpan="2">Date and Time</th>
                                <th colSpan="3">Vital Signs</th>
                                <th rowSpan="2">Chief Complaint</th>
                                <th colSpan="2">Subjective and Objective Complaints</th>
                                <th rowSpan="2">Impression/Diagnosis</th>
                                <th rowSpan="2">Treatment/Management</th>
                                <th rowSpan="2">Doctor</th>
                                <th rowSpan="2">NOD</th>
                                <th rowSpan="2">Remark</th>
                              </tr>
                              <tr>
                                <th>BP</th>
                                <th>PR</th>
                                <th>RR</th>
                                <th>Subjective</th>
                                <th>Objective</th>
                              </tr>
                            </>
                          ) : (
                            <tr>
                              {['Date', 'Time', 'Patient ID', 'Name', 'Program', 'Reason', 'Service', 'Category', 'BP', 'Temperature', 'Height', 'Weight', 'Diagnosis', 'Physician', 'Assistance'].map((heading) => (
                                <th key={heading}>{heading}</th>
                              ))}
                            </tr>
                          )}
                        </thead>
                        <tbody>
                          {patientRecords.length ? (
                            patientRecords.map((record) => studentRecordOpen ? (
                              <tr key={record.id}>
                                <td>{[record.date, record.time].filter(Boolean).join(' ') || 'Not recorded'}</td>
                                <td>{record.bp || 'Not recorded'}</td>
                                <td>{record.pr || 'Not recorded'}</td>
                                <td>{record.rr || 'Not recorded'}</td>
                                <td>{record.chiefComplaint || record.purpose || 'Not recorded'}</td>
                                <td>{record.subjective || record.subjectiveObjective || 'Not recorded'}</td>
                                <td>{record.objective || 'Not recorded'}</td>
                                <td>{record.impression || record.diagnosis || 'Not recorded'}</td>
                                <td>{record.treatmentManagement || record.treatment || record.management || 'Not recorded'}</td>
                                <td>{record.doctor || record.physician || 'Not recorded'}</td>
                                <td>{record.nod || 'Not recorded'}</td>
                                <td>{record.remarks || record.assistance || 'Not recorded'}</td>
                              </tr>
                            ) : (
                              <tr key={record.id}>
                                <td>{record.date || 'Not recorded'}</td>
                                <td>{record.time || 'Not recorded'}</td>
                                <td>{record.studentId || patient.studentId}</td>
                                <td>{record.name || patient.name}</td>
                                <td>{record.course || patient.course || 'Not recorded'}</td>
                                <td>{record.chiefComplaint || record.purpose || 'Not recorded'}</td>
                                <td>{record.service || 'Not recorded'}</td>
                                <td>{record.category || 'Unclassified'}</td>
                                <td>{record.bp || 'Not recorded'}</td>
                                <td>{record.temperature || 'Not recorded'}</td>
                                <td>{record.height || 'Not recorded'}</td>
                                <td>{record.weight || 'Not recorded'}</td>
                                <td>{record.impression || record.diagnosis || 'Not recorded'}</td>
                                <td>{record.doctor || record.physician || 'Not recorded'}</td>
                                <td>{record.assistance || record.remarks || 'Not recorded'}</td>
                              </tr>
                            ))
                          ) : (
                            <tr><td colSpan={studentRecordOpen ? 12 : 15} className="empty">No visits recorded.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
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
      <Modal open={deleteOpen && !!patient} onClose={() => setDeleteOpen(false)} className="narrow" labelledBy="deletePatientTitle">
        <h2 id="deletePatientTitle">Delete patient record?</h2>
        <p>
          This permanently removes <strong>{patient?.name}</strong> ({patient?.studentId}) and their profile,
          medical and dental records, requests, queue entries, and consultation history from this browser.
        </p>
        <p className="form-error" role="alert">{deleteError}</p>
        <div className="actions">
          <button type="button" className="decline" onClick={confirmDelete}>Delete permanently</button>
          <button type="button" className="neutral" onClick={() => setDeleteOpen(false)}>Cancel</button>
        </div>
      </Modal>
      <Modal
        open={dentalOpen}
        onClose={() => setDentalOpen(false)}
        className={`dental-record-dialog ${dentalRecords.length > 1 ? 'has-multiple-records' : 'single-dental-record'}`}
        labelledBy="patientDentalRecordsTitle"
      >
        <h2 id="patientDentalRecordsTitle">Dental Records</h2>
        <p className="notice">{patient?.name} · {patient?.studentId}</p>
        <div className={`dental-record-browser ${dentalRecords.length > 1 ? 'multiple' : 'single'}`}>
          {dentalRecords.length > 1 && (
            <div className="dental-record-list" aria-label="Dental examinations">
              {dentalRecords.map((record) => (
                <button
                  type="button"
                  key={record.id}
                  className={`dental-record-date ${selectedDentalId === record.id ? 'active' : ''}`}
                  onClick={() => setSelectedDentalId(record.id)}
                >
                  <span className="dental-record-date-main">
                    <strong>Dental Examination · {record.date}</strong>
                    <span>{record.time}</span>
                  </span>
                  <span className="dental-record-count">{record.odontogram?.length || 0} teeth selected</span>
                </button>
              ))}
            </div>
          )}
          <div className="dental-record-detail" aria-live="polite">
            {(dentalRecords.length === 1 ? dentalRecords[0] : selectedDentalRecord) && (() => {
              const record = dentalRecords.length === 1 ? dentalRecords[0] : selectedDentalRecord;
              return (
                <div className={`dental-record-card ${dentalRecords.length === 1 ? 'single' : ''}`} key={record.id}>
                  <div className="dental-record-heading">
                    <strong>Dental Examination · {record.date} {record.time}</strong>
                    <span>{record.odontogram?.length || 0} teeth selected</span>
                  </div>
                  <div className="dental-selected-teeth">
                    <b>Marked teeth:</b>{' '}
                    {record.odontogram?.length ? record.odontogram.join(', ') : 'No teeth marked'}
                  </div>
                  <svg className="jaw-chart dental-record-chart" viewBox="0 0 547 719" aria-label={`Odontogram for ${record.date}`}>
                    <image width="547" height="719" href={jawImage} />
                    <g>
                      {DENTAL_TEETH.map(({ n, x, y, rx, ry, r }) => (
                        <ellipse
                          key={n}
                          className={`jaw-tooth ${record.odontogram?.includes(n) ? 'active' : ''}`}
                          style={{ '--c': dentalTypeForTooth(n)[1] }}
                          cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${r} ${x} ${y})`}
                        />
                      ))}
                    </g>
                  </svg>
                  <div className="dental-record-remarks">
                    <b>Remarks:</b> {record.remarks || 'No remarks'}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
        <div className="actions">
          <button type="button" className="neutral" onClick={() => setDentalOpen(false)}>Close</button>
        </div>
      </Modal>
    </section>
  );
}
