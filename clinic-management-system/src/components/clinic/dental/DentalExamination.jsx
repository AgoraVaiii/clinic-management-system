import { useRef, useState } from 'react';
import jawImage from '../../../assets/dental-jaw.png';
import { downloadFile } from '../../../utils/format';
import { useClinicState } from '../../../services/clinicStore';
import { saveDentalRecord } from '../../../services/clinicService';

// FDI permanent dentition; positions are approximate overlays on the 547x719 reference image.
const TEETH = [
  { n: 18, x: 149, y: 270, rx: 22, ry: 24, r: 0 }, { n: 17, x: 155, y: 222, rx: 22, ry: 24, r: 10 },
  { n: 16, x: 166, y: 175, rx: 22, ry: 25, r: 17 }, { n: 15, x: 180, y: 132, rx: 20, ry: 21, r: 25 },
  { n: 14, x: 199, y: 102, rx: 18, ry: 19, r: 35 }, { n: 13, x: 221, y: 81, rx: 13, ry: 16, r: 40 },
  { n: 12, x: 245, y: 67, rx: 14, ry: 17, r: -22 }, { n: 11, x: 275, y: 63, rx: 15, ry: 18, r: -8 },
  { n: 21, x: 308, y: 63, rx: 15, ry: 18, r: 8 }, { n: 22, x: 338, y: 68, rx: 14, ry: 17, r: 22 },
  { n: 23, x: 358, y: 83, rx: 13, ry: 15, r: -40 }, { n: 24, x: 378, y: 103, rx: 18, ry: 19, r: -35 },
  { n: 25, x: 394, y: 132, rx: 20, ry: 21, r: -25 }, { n: 26, x: 410, y: 175, rx: 22, ry: 25, r: -17 },
  { n: 27, x: 420, y: 222, rx: 22, ry: 24, r: -10 }, { n: 28, x: 425, y: 270, rx: 22, ry: 24, r: 0 },
  { n: 48, x: 148, y: 442, rx: 22, ry: 24, r: 0 }, { n: 47, x: 155, y: 490, rx: 22, ry: 24, r: -10 },
  { n: 46, x: 166, y: 537, rx: 22, ry: 24, r: -18 }, { n: 45, x: 179, y: 580, rx: 20, ry: 21, r: -25 },
  { n: 44, x: 199, y: 612, rx: 18, ry: 19, r: -35 }, { n: 43, x: 223, y: 629, rx: 13, ry: 19, r: 30 },
  { n: 42, x: 246, y: 642, rx: 13, ry: 19, r: 18 }, { n: 41, x: 272, y: 645, rx: 12, ry: 20, r: 4 },
  { n: 31, x: 298, y: 645, rx: 12, ry: 20, r: -4 }, { n: 32, x: 325, y: 642, rx: 13, ry: 19, r: -18 },
  { n: 33, x: 350, y: 630, rx: 13, ry: 19, r: -30 }, { n: 34, x: 375, y: 612, rx: 18, ry: 19, r: 35 },
  { n: 35, x: 394, y: 581, rx: 20, ry: 21, r: 25 }, { n: 36, x: 408, y: 537, rx: 22, ry: 24, r: 18 },
  { n: 37, x: 419, y: 490, rx: 22, ry: 24, r: 10 }, { n: 38, x: 426, y: 442, rx: 22, ry: 24, r: 0 },
];
const TYPES = [['Incisors', '#a77a20'], ['Canines', '#368343'], ['Premolars', '#962b82'], ['Molars', '#354b94']];
const typeOf = (n) => TYPES[n % 10 <= 2 ? 0 : n % 10 === 3 ? 1 : n % 10 <= 5 ? 2 : 3];

const LOCAL_TEETH = TEETH.map((tooth, index) => ({ ...tooth, n: index + 1 }));

/** Interactive odontogram for marking teeth during an oral examination. */
export default function DentalExamination() {
  const state = useClinicState();
  const [search, setSearch] = useState('');
  const [patientId, setPatientId] = useState('');
  const [selected, setSelected] = useState(() => new Map());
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
      const next = new Map(previous);
      if (on) next.set(n, next.get(n) || '');
      else next.delete(n);
      return next;
    });
  const toggle = (n) => setTooth(n, !selected.has(n));
  const setRemark = (n, remark) =>
    setSelected((previous) => {
      const next = new Map(previous);
      next.set(n, remark);
      return next;
    });

  function handleQuickEntry(e) {
    e.preventDefault();
    const raw = entry.trim();
    const n = Number(raw);
    if (!/^\d{1,2}$/.test(raw) || n < 1 || n > 32) {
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
      setSelected(new Map());
      setMessage('Selection cleared.');
    }
  }

  function handleExport() {
    const data = { numbering: 'Clinic 1–32', markedTeeth: sorted.map((n) => ({ tooth: n, remark: selected.get(n) || '' })) };
    downloadFile('dental-selection.json', JSON.stringify(data, null, 2), 'application/json');
  }

  async function handleAddRecord() {
    if (!patient) return setMessage('Search and select a student before adding a dental record.');
    const teeth = sorted.map((number) => ({ number, remark: selected.get(number) || '' }));
    const result = await saveDentalRecord(patient.studentId, teeth);
    if (!result.ok) return setMessage(result.error);
    setMessage(`Dental record added for ${patient.name}.`);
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
                {LOCAL_TEETH.map(({ n, x, y, rx, ry, r }) => (
                  <ellipse
                    key={n}
                    className={`jaw-tooth ${selected.has(n) ? 'active' : ''}`}
                    style={{ '--c': typeOf(n)[1] }}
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
              {TYPES.map(([name, color]) => (
                <span key={name}><i className="dental-dot" style={{ '--c': color }} />{name}</span>
              ))}
            </div>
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
                ? sorted.map((n) => (
                  <div className="dental-tooth-remark" key={n}>
                    <button type="button" className="dental-chip" style={{ '--c': typeOf(n)[1] }} aria-label={`Unmark tooth ${n}`} onClick={() => setTooth(n, false)}>
                      {n} ×
                    </button>
                    <input aria-label={`Remarks for tooth ${n}`} placeholder={`Remarks for tooth ${n}`} value={selected.get(n) || ''} onChange={(e) => setRemark(n, e.target.value)} />
                  </div>
                ))
                : 'No teeth marked yet.'}
            </div>
            <div className="dental-actions no-print">
              <button type="button" onClick={handleAddRecord}>Add Dental Record</button>
              <button type="button" onClick={handleExport}>Export selection</button>
              <button type="button" className="dental-secondary" onClick={() => window.print()}>Print chart</button>
              <button type="button" className="dental-secondary" onClick={handleClear}>Clear all</button>
            </div>
          </aside>
        </div>
        <footer className="dental-footer no-print">Prototype · Anatomical reference image with approximate tooth highlight overlays. No patient records are stored.</footer>
      </div>
    </section>
  );
}
