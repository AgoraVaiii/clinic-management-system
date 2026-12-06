import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { downloadFile, toIso } from '../../../utils/format';
import VisitTable from './VisitTable';
import { CASE_CATEGORIES } from '../../../constants/options';

const ALL_CATEGORIES = [...CASE_CATEGORIES, 'Unclassified'];
const EMPTY_FILTERS = { search: '', from: '', to: '', category: '' };
const CSV_FIELDS = ['date', 'time', 'studentId', 'name', 'course', 'purpose', 'service', 'category', 'bp', 'temperature', 'height', 'weight', 'diagnosis', 'physician', 'assistance'];

function filterVisits(records, { search, from, to, category }) {
  const q = search.trim().toLowerCase();
  return records
    .filter((r) => {
      const d = toIso(r.date);
      return (
        d &&
        (!from || d >= from) &&
        (!to || d <= to) &&
        (!category || (r.category || 'Unclassified') === category) &&
        (!q || [r.name, r.studentId, r.course, r.purpose, r.diagnosis, r.category, r.service].some((v) => String(v || '').toLowerCase().includes(q)))
      );
    })
    .sort((a, b) => toIso(b.date).localeCompare(toIso(a.date)));
}

function exportCsv(rows) {
  // Prefix cells that start with = + @ - so spreadsheet apps don't treat them as formulas.
  const quote = (v) => '"' + String(v ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
  const csv = [CSV_FIELDS.join(','), ...rows.map((r) => CSV_FIELDS.map((k) => quote(r[k])).join(','))].join('\r\n');
  downloadFile('clinic-visit-census.csv', csv, 'text/csv;charset=utf-8');
}

/** "Clinic Census & Visit Logs" view: visit counts by category/service and daily visit logs. */
export default function CensusLogs() {
  const { medicalRecords } = useClinicState();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  const rows = filterVisits(medicalRecords, filters);
  const days = new Map();
  for (const r of rows) {
    const d = toIso(r.date);
    if (!days.has(d)) days.set(d, []);
    days.get(d).push(r);
  }
  const services = new Map();
  for (const r of rows) services.set(r.service || 'Not recorded', (services.get(r.service || 'Not recorded') || 0) + 1);
  const cards = [
    ['Total visits', rows.length],
    ['Unique patients', new Set(rows.map((r) => r.studentId).filter(Boolean)).size],
    ...ALL_CATEGORIES.map((c) => [c, rows.filter((r) => (r.category || 'Unclassified') === c).length]),
  ];

  return (
    <section className="view">
      <section className="panel">
        <div className="panel-title">CLINIC CENSUS &amp; VISIT LOGS <span className="count">{rows.length} VISITS | {days.size} DAYS</span></div>
        <div className="records-toolbar">
          <div className="records-filters">
            <input type="search" placeholder="Search ID, name, reason or diagnosis" aria-label="Search visits" value={filters.search} onChange={set('search')} />
            <label className="date-label">From <input type="date" value={filters.from} onChange={set('from')} /></label>
            <label className="date-label">To <input type="date" value={filters.to} onChange={set('to')} /></label>
            <select value={filters.category} onChange={set('category')} aria-label="Filter by case category">
              <option value="">All case categories</option>
              {ALL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <button type="button" className="neutral" onClick={() => setFilters(EMPTY_FILTERS)}>Reset filters</button>
            <button type="button" className="approve" onClick={() => exportCsv(rows)}>Export CSV</button>
          </div>
        </div>
        <div className="census-grid">
          {cards.map(([label, value]) => (
            <div className="census-card" key={label}><span>{label}</span><strong>{value}</strong></div>
          ))}
        </div>
        <h3 className="history-heading">Case and service breakdown</h3>
        <div className="records-table-wrap">
          <table className="history-table">
            <thead><tr><th>Service type</th><th>Visits</th></tr></thead>
            <tbody>
              {[...services].map(([service, count]) => (
                <tr key={service}><td>{service}</td><td>{count}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 className="history-heading">Daily clinic visit logs</h3>
        <div className="daily-log-list">
          {days.size ? (
            [...days].map(([date, visits]) => (
              <article className="log-day" key={date}>
                <div className="log-day-header">{date} <span>{visits.length} visits</span></div>
                <VisitTable rows={visits} />
              </article>
            ))
          ) : (
            <div className="empty">No matching visits.</div>
          )}
        </div>
        <p className="notice">
          Counts are documented visits, not unique patients unless labeled. Categories are explicitly recorded, not
          inferred from symptoms. Includes visits outside class days. Pending requests are excluded.
        </p>
      </section>
    </section>
  );
}
