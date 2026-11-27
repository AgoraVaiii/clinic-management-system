import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { formatTime, toIso } from '../../../utils/format';

/** "Consultation History" view: completed, declined and cancelled consultations. */
export default function ConsultationHistory() {
  const { consultations } = useClinicState();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const q = search.trim().toLowerCase();
  const rows = consultations.filter((r) => {
    const date = toIso(r.assignedDate || r.date);
    return (
      (!status || r.status === status) &&
      (!q || [r.name, r.studentId, r.concern, r.course].some((v) => String(v || '').toLowerCase().includes(q))) &&
      (!from || date >= from) &&
      (!to || date <= to)
    );
  });

  return (
    <section className="view">
      <section className="panel">
        <div className="panel-title">CONSULTATION HISTORY <span className="count">({rows.length})</span></div>
        <div className="records-toolbar">
          <div className="records-filters">
            <input type="search" placeholder="Search student, ID, or concern..." aria-label="Search consultation history" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
              <option value="">All Statuses</option>
              <option>Completed</option>
              <option>Declined</option>
              <option>Cancelled</option>
            </select>
            <label className="date-label">From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="History from date" /></label>
            <label className="date-label">To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="History to date" /></label>
          </div>
        </div>
        <div className="records-table-wrap">
          <table className="records-table">
            <thead>
              <tr><th>STUDENT NAME</th><th>STUDENT ID</th><th>COURSE</th><th>CONCERN</th><th>SCHEDULE</th><th>STATUS</th><th>REMARKS</th></tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{s.studentId}</td>
                    <td>{s.course}</td>
                    <td>{s.concern}</td>
                    <td>{s.assignedDate || s.date} {formatTime(s.assignedTime || s.preferredTime)}</td>
                    <td>{s.status}</td>
                    <td style={{ whiteSpace: 'normal', minWidth: 180 }}>{s.remarks}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={7} className="empty">No consultation history matches your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
