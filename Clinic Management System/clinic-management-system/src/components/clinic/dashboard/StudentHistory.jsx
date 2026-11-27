import { useClinicState } from '../../../services/clinicStore';
import { getStudentRecords } from '../../../services/clinicService';

/**
 * "HISTORY OF THE STUDENT" panel: student info and previous medical records.
 * Props: student — any object with studentId, name, course, year, classification (or null).
 */
export default function StudentHistory({ student }) {
  const state = useClinicState();
  const records = student ? getStudentRecords(state, student.studentId) : [];

  return (
    <section className="panel" aria-label="Selected student's history">
      <div className="panel-title">HISTORY OF THE STUDENT</div>
      <div className="section-content">
        {!student ? (
          <div className="empty">Student information and previous medical records will appear here.</div>
        ) : (
          <>
            <div className="info-grid">
              {[
                ['NAME', student.name],
                ['STUDENT ID', student.studentId],
                ['COURSE', student.course],
                ['YEAR LEVEL', student.year],
                ['CLASSIFICATION', student.classification || 'Not specified'],
              ].map(([label, value]) => (
                <div className="info-item" key={label}>
                  <label>{label}</label>
                  <p>{value}</p>
                </div>
              ))}
            </div>
            <h3 className="history-heading">Previous Medical Records</h3>
            {records.length ? (
              <div className="table-wrap">
                <table className="history-table">
                  <thead>
                    <tr><th>DATE</th><th>BP</th><th>TEMPERATURE</th><th>PURPOSE</th><th>HEIGHT</th><th>WEIGHT</th></tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.id}>
                        <td>{r.date}</td><td>{r.bp}</td><td>{r.temperature}</td><td>{r.purpose}</td><td>{r.height}</td><td>{r.weight}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">No previous medical records found.</div>
            )}
            <p className="notice">Demo only; these records are fictional.</p>
          </>
        )}
      </div>
    </section>
  );
}
