import { useEffect, useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { toIso } from '../../../utils/format';
import RecordDialog from './RecordDialog';
import { COURSE_FILTERS, YEAR_LEVELS } from '../../../constants/options';

const PER_PAGE = 8;

/**
 * "Student Medical Records" view: searchable, paginated table with add/edit.
 * Props: initialSearch (optional) — e.g. a student ID when opened from the Students view.
 */
export default function MedicalRecords({ initialSearch = '' }) {
  const { medicalRecords } = useClinicState();
  const [apiRecords, setApiRecords] = useState(null);
  const [apiError, setApiError] = useState('');
  const [filters, setFilters] = useState({ search: initialSearch, course: '', year: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { mode: 'create' } | { mode: 'edit', record }

  useEffect(() => {
    const controller = new AbortController();
    const apiBase = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8080' : '');

    fetch(`${apiBase}/api/demo/medical-records`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Backend returned HTTP ${response.status}.`);
        return response.json();
      })
      .then((records) => {
        setApiRecords(records);
        setApiError('');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setApiError(error.message || 'Could not connect to the clinic API.');
      });

    return () => controller.abort();
  }, []);

  const records = apiRecords ?? medicalRecords;
  const usingBackend = apiRecords !== null;

  const setFilter = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };

  const q = filters.search.trim().toLowerCase();
  const filtered = records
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
          <button type="button" className="approve" disabled={usingBackend} title={usingBackend ? 'Database write actions are not connected yet.' : undefined} onClick={() => setDialog({ mode: 'create' })}>+ Add Medical Record</button>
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
        </div>
        <div className="records-table-wrap">
          <table className="records-table">
            <thead>
              <tr><th>DATE AND TIME</th><th>NAME</th><th>COURSE</th><th>YEAR LEVEL</th><th>BLOOD PRESSURE</th><th>VITAL SIGNS</th><th>TEMPERATURE</th><th>HEIGHT</th><th>WEIGHT</th><th>PURPOSE</th><th>ACTIONS</th></tr>
            </thead>
            <tbody>
              {pageRows.length ? (
                pageRows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}{r.time ? ` ${r.time}` : ''}</td><td>{r.name}</td><td>{r.course}</td><td>{r.year}</td><td>{r.bp}</td>
                    <td>{r.pr ? `PR ${r.pr}` : ''}{r.rr ? `${r.pr ? ' / ' : ''}RR ${r.rr}` : ''}</td><td>{r.temperature}</td><td>{r.height}</td><td>{r.weight}</td><td>{r.purpose}</td>
                    <td><button type="button" className="neutral" disabled={usingBackend} title={usingBackend ? 'Database write actions are not connected yet.' : undefined} onClick={() => setDialog({ mode: 'edit', record: r })}>Edit</button></td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={11} className="empty">No student records match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <p>{filtered.length ? `Showing ${start + 1}–${Math.min(start + PER_PAGE, filtered.length)} of ${filtered.length} records` : 'No matching records'}</p>
          <div className="page-actions">
            <button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</button>
            <button type="button" disabled={current >= totalPages} onClick={() => setPage(current + 1)}>Next</button>
          </div>
        </div>
        <p className="notice" role="status">
          {usingBackend
            ? `Read-only fictional test records loaded from Spring Boot and Supabase (${apiRecords.length} total).`
            : apiError
              ? `Backend connection failed: ${apiError}. Showing this browser’s local demo data instead.`
              : 'Connecting to the Spring Boot backend…'}
        </p>
      </section>
      <RecordDialog open={!!dialog} mode={dialog?.mode} record={dialog?.record} onClose={() => setDialog(null)} />
    </section>
  );
}
