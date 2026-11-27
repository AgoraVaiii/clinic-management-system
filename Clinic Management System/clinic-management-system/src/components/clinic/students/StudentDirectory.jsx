import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import StudentDialog from './StudentDialog';

/**
 * "Students" view: student directory with add/edit.
 * Props: onViewRecords(studentId) — optional; shows the "View records" button when given.
 */
export default function StudentDirectory({ onViewRecords }) {
  const { students, medicalRecords } = useClinicState();
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null); // { student } — student null = add

  const q = search.trim().toLowerCase();
  const rows = students
    .filter((s) => [s.studentId, s.name, s.course, s.year, s.classification].some((v) => String(v || '').toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <section className="view">
      <section className="panel">
        <div className="panel-title">STUDENT DIRECTORY <span className="count">{rows.length} STUDENTS</span></div>
        <div className="records-toolbar">
          <button type="button" className="approve" onClick={() => setDialog({ student: null })}>+ Add Student</button>
          <div className="records-filters">
            <input type="search" placeholder="Search student ID, name, course..." aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="records-table-wrap">
          <table className="records-table">
            <thead>
              <tr><th>STUDENT ID</th><th>NAME</th><th>COURSE</th><th>YEAR LEVEL</th><th>CLASSIFICATION</th><th>MEDICAL RECORDS</th><th>ACTION</th></tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((s) => (
                  <tr key={s.studentId}>
                    <td>{s.studentId}</td>
                    <td>{s.name}</td>
                    <td>{s.course}</td>
                    <td>{s.year}</td>
                    <td>{s.classification || '—'}</td>
                    <td>{medicalRecords.filter((r) => r.studentId === s.studentId).length}</td>
                    <td>
                      <button type="button" className="neutral" onClick={() => setDialog({ student: s })}>Edit</button>{' '}
                      {onViewRecords && (
                        <button type="button" className="neutral" onClick={() => onViewRecords(s.studentId)}>View records</button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={7} className="empty">No students found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="notice">Students are stored separately from their clinic visits. A student may have multiple medical records.</p>
      </section>
      <StudentDialog open={!!dialog} student={dialog?.student} onClose={() => setDialog(null)} />
    </section>
  );
}
