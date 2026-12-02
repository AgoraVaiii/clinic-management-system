import { useState } from 'react';
import { BACKEND_ENABLED, seedTestRecords, useClinicState } from '../../../services/clinicStore';
import { toIso } from '../../../utils/format';
import RecordDialog from './RecordDialog';
import { COURSE_FILTERS, YEAR_LEVELS } from '../../../constants/options';

const PER_PAGE = 8;

export default function MedicalRecords({ initialSearch = '' }) {
  const { medicalRecords } = useClinicState();
  const [filters, setFilters] = useState({ search: initialSearch, course: '', year: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMessage('');
    const result = await seedTestRecords();
    setSeeding(false);
    if (result.ok) {
      setFilters({ search: '', course: '', year: '', from: '', to: '' });
      setPage(1);
      setSeedMessage('Added 1,000 fictional test records. Existing non-test records were kept.');
    } else {
      setSeedMessage(result.error);
    }
  };

  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };

  const q = filters.search.trim().toLowerCase();
  const filtered = medicalRecords
    .filter((r) => {
      const date = toIso(r.date);
      return (
        (!q || [r.name, r.studentId, r.course, r.purpose, r.date].some((v) => String(v || '').toLowerCase().includes(q))) &&
        (!filters.course || r.course === filters.course) &&
        (!filters.year || r.year === filters.year) &&
        (!filters.from || date >= filters.from) &&
        (!filters.to || date <= filters.to)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * PER_PAGE;
  const pageRows = filtered.slice(start, start + PER_PAGE);

  return (
    <section className="view">
      <section className="panel">
        <div className="panel-title">
          <span>STUDENT MEDICAL RECORDS</span>
          <span className="count">{filtered.length} RECORDS</span>
        </div>
        <div className="records-toolbar">
          <button type="button" className="approve" onClick={() => setDialog({ mode: 'create' })}>+ Add Medical Record</button>
          <button type="button" className="neutral" onClick={handleSeed} disabled={!BACKEND_ENABLED || seeding}>
            {seeding ? 'Generating…' : 'Generate 1,000 Fictional Test Records'}
          </button>
          <div className="records-filters">
            <input type="search" placeholder="Search by student name, ID, or purpose..." aria-label="Search student medical records" value={filters.search} onChange={setFilter('search')} />
            <select value={filters.course} onChange={setFilter('course')} aria-label="Filter by course">
              <option value="">All Courses</option>
              {COURSE_FILTERS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={filters.year} onChange={setFilter('year')} aria-label="Filter by year level">
              <option value="">All Year Levels</option>
              {YEAR_LEVELS.map((y) => <option key={y}>{y}</option>)}
            </select>
            <label className="date-label">From <input type="date" value={filters.from} onChange={setFilter('from')} aria-label="Medical records from date" /></label>
            <label className="date-label">To <input type="date" value={filters.to} onChange={setFilter('to')} aria-label="Medical records to date" /></label>
          </div>
          <div className="records-summary">{filtered.length} matching record{filtered.length === 1 ? '' : 's'}</div>
          {seedMessage && <p className="notice" role="status">{seedMessage}</p>}
          {!BACKEND_ENABLED && <p className="notice">Connect the Spring Boot API to generate and store the 1,000 test records in Supabase.</p>}
        </div>
        <div className="records-table-wrap">
          <table className="records-table">
            <thead>
              <tr><th>DATE</th><th>NAME</th><th>COURSE</th><th>YEAR LEVEL</th><th>BLOOD PRESSURE</th><th>TEMPERATURE</th><th>HEIGHT</th><th>WEIGHT</th><th>PURPOSE</th><th>ACTIONS</th></tr>
            </thead>
            <tbody>
              {pageRows.length ? (
                pageRows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td><td>{r.name}</td><td>{r.course}</td><td>{r.year}</td><td>{r.bp}</td>
                    <td>{r.temperature}</td><td>{r.height}</td><td>{r.weight}</td>
                    <td>{r.testData ? <strong>TEST DATA · </strong> : null}{r.purpose}</td>
                    <td><button type="button" className="neutral" onClick={() => setDialog({ mode: 'edit', record: r })}>Edit</button></td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={10} className="empty">No student records match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <p>{filtered.length ? <>Showing {start + 1}–{Math.min(start + PER_PAGE, filtered.length)} of {filtered.length} records</> : 'No matching records'}</p>
          <div className="page-actions">
            <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</button>
            <button type="button" disabled={current >= totalPages} onClick={() => setPage(current + 1)}>Next</button>
          </div>
        </div>
        <p className="notice">
          Fictional test rows are visibly marked. Do not enter real patient information until authentication and access controls are configured.
        </p>
      </section>
      <RecordDialog open={!!dialog} mode={dialog?.mode} record={dialog?.record} onClose={() => setDialog(null)} />
    </section>
  );
}