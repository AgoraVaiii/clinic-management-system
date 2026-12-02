import { useRef, useState } from 'react';
import jawImage from '../../../assets/dental-jaw.png';
import { downloadFile } from '../../../utils/format';
import { useClinicState } from '../../../services/clinicStore';
import { saveDentalRecord } from '../../../services/clinicService';
import { DENTAL_TEETH, DENTAL_TYPES, dentalTypeForTooth } from '../../../constants/dental';
import Modal from '../../common/Modal';

/** Interactive odontogram for marking teeth during an oral examination. */
export default function DentalExamination() {
  const state = useClinicState();
  const [search, setSearch] = useState('');
  const [patientId, setPatientId] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [remarks, setRemarks] = useState('');
  const [successOpen, setSuccessOpen] = useState(false);
  const [savedPatientName, setSavedPatientName] = useState('');
  const [entry, setEntry] = useState('');
  const [message, setMessage] = useState('');
  const inputRef = useRef(null);

  const q = search.trim().toLowerCase();
  const matches = q
    ? state.students.filter((student) => [student.studentId, student.name].some((value) => String(value || '').toLowerCase().includes(q)))
    : [];
  const patient = state.students.find((student) => student.studentId === patientId);

  const setTooth = (n, on) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (on) next.add(n);
      else next.delete(n);
      return next;
    });
  const toggle = (n) => setTooth(n, !selected.has(n));

  function handleQuickEntry(e) {
    e.preventDefault();
    const raw = entry.trim();
    const n = Number(raw);
    if (!/^\d{1,2}$/.test(raw) || !DENTAL_TEETH.some((tooth) => tooth.n === n)) {
      setMessage('Enter a valid tooth number from 1 to 32.');
      return;
    }
    setMessage(selected.has(n) ? `Tooth ${n} is already marked.` : `Tooth ${n} marked.`);
    setTooth(n, true);
    setEntry('');
    inputRef.current?.focus();
  }

  function handleClear() {
    if (selected.size && confirm('Clear all marked teeth?')) {
      setSelected(new Set());
      setRemarks('');
      setMessage('Selection cleared.');
    }
  }

  function handleExport() {
    const data = { numbering: 'Chart 1–32', markedTeeth: sorted, remarks };
    downloadFile('dental-selection.json', JSON.stringify(data, null, 2), 'application/json');
  }

  async function handleAddRecord() {
    if (!patient) return setMessage('Search and select a student before adding a dental record.');
    const result = await saveDentalRecord(patient.studentId, sorted, remarks);
    if (!result.ok) return setMessage(result.error);
    setMessage(`Dental record added for ${patient.name}.`);
    setSavedPatientName(patient.name);
    setSuccessOpen(true);
  }

  const sorted = [...selected.keys()].sort((a, b) => a - b);

  return (
    <section className="view dental-exam">
      <div className="dental-header no-print">
        <strong>+ Clinic workspace / Dental</strong>
        <small>Permanent dentition · Clinic numbering 1–32</small>
      </div>
      <div className="dental-main">
        <h1>Dental examination</h1>
        <p>Mark teeth for review during the oral examination.</p>
        <section className="dental-panel dental-search no-print">
          <label htmlFor="dentalPatientSearch">Search student</label>
          <input id="dentalPatientSearch" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Enter student name or ID" />
          <div className="dental-patient-matches">
            {matches.map((student) => (
              <button type="button" key={student.studentId} className={patientId === student.studentId ? 'active' : ''} onClick={() => { setPatientId(student.studentId); setSearch(student.name); setMessage(`${student.name} selected.`); }}>
                {student.name} · {student.studentId}
              </button>
            ))}
          </div>
          {patient && <p className="dental-selected-patient">Selected patient: <strong>{patient.name}</strong> ({patient.studentId})</p>}
        </section>
        <div className="dental-layout">
          <section className="dental-panel">
            <h2>Odontogram</h2>
            <p>Click any tooth to mark or unmark it.</p>
            <div className="dental-sides"><span>Patient&apos;s right</span><span>Patient&apos;s left</span></div>
            <div className="dental-jaw-label">Upper and lower jaw</div>
            <svg className="jaw-chart" viewBox="0 0 547 719" aria-label="Interactive upper and lower jaw" xmlns="http://www.w3.org/2000/svg">
              <image width="547" height="719" href={jawImage} />
              <g>
                {DENTAL_TEETH.map(({ n, x, y, rx, ry, r }) => (
                  <ellipse
                    key={n}
                    className={`jaw-tooth ${selected.has(n) ? 'active' : ''}`}
                    style={{ '--c': dentalTypeForTooth(n)[1] }}
                    cx={x} cy={y} rx={rx} ry={ry}
                    transform={`rotate(${r} ${x} ${y})`}
                    tabIndex={0}
                    role="button"
                    aria-label={`Tooth ${n}`}
                    aria-pressed={selected.has(n)}
                    onClick={() => toggle(n)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggle(n);
                      }
                    }}
                  />
                ))}
              </g>
            </svg>
            <div className="dental-legend">
              {DENTAL_TYPES.map(([name, color]) => (
                <span key={name}><i className="dental-dot" style={{ '--c': color }} />{name}</span>
              ))}
            </div>
            <Modal open={successOpen} onClose={() => setSuccessOpen(false)} className="narrow" labelledBy="dentalRecordAddedTitle">
              <h2 id="dentalRecordAddedTitle">Dental Record Added</h2>
              <p>The dental examination for <strong>{savedPatientName}</strong> has been recorded successfully.</p>
              <div className="actions">
                <button type="button" className="approve" onClick={() => setSuccessOpen(false)}>OK</button>
              </div>
            </Modal>
          </section>
          <aside className="dental-panel">
            <h2>Quick entry</h2>
            <p>Type the number called by the dentist and press Enter.</p>
            <form className="dental-quick no-print" onSubmit={handleQuickEntry}>
              <input ref={inputRef} type="text" inputMode="numeric" maxLength={2} placeholder="e.g. 16" aria-label="Tooth number" autoComplete="off" value={entry} onChange={(e) => setEntry(e.target.value)} />
              <button type="submit">Mark</button>
            </form>
            <div className="dental-message" role="status">{message}</div>
            <hr className="dental-divider" />
            <h2>Marked teeth <span className="dental-count">({selected.size} of 32)</span></h2>
            <div className="dental-chips" aria-live="polite">
              {sorted.length
                ?                 sorted.map((n) => (
                  <button type="button" key={n} className="dental-chip" style={{ '--c': dentalTypeForTooth(n)[1] }} aria-label={`Unmark tooth ${n}`} onClick={() => setTooth(n, false)}>
                    {n} ×
                  </button>
                ))
                : 'No teeth marked yet.'}
            </div>
            <label className="dental-remarks-label" htmlFor="dentalRemarks">Remarks</label>
            <textarea id="dentalRemarks" className="dental-remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Enter overall findings and remarks for this dental examination." />
            <div className="dental-actions no-print">
              <button type="button" onClick={handleAddRecord}>Add Dental Record</button>
              <button type="button" onClick={handleExport}>Export selection</button>
              <button type="button" className="dental-secondary" onClick={() => window.print()}>Print chart</button>
              <button type="button" className="dental-secondary" onClick={handleClear}>Clear all</button>
            </div>
          </aside>
        </div>
        <footer className="dental-footer no-print">Numbered odontogram · Select a tooth on the image or enter its printed number.</footer>
      </div>
    </section>
  );
}
