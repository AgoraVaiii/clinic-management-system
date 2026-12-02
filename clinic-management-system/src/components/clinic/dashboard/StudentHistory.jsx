import { useClinicState } from '../../../services/clinicStore';
import { getStudentRecords } from '../../../services/clinicService';

/**
 * "PATIENT INFORMATION" panel: student info and medical records.
 * Props: student — any object with studentId, name, course, year, classification (or null).
 */
export default function StudentHistory({ student }) {
  const state = useClinicState();
  const records = student ? getStudentRecords(state, student.studentId) : [];

  return (
    <section className="panel" aria-label="Selected student's history">
      <div className="panel-title">PATIENT INFORMATION</div>
      <div className="section-content">
        {!student ? (
          <div className="empty">Patient information and medical records will appear here.</div>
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
            <h3 className="history-heading">Medical Records</h3>
            {records.length ? (
              <div className="table-wrap">
                <table className="history-table">
                  <thead>
                    <tr><th>DATE AND TIME</th><th>BP</th><th>VITAL SIGNS</th><th>TEMPERATURE</th><th>PURPOSE</th><th>HEIGHT</th><th>WEIGHT</th></tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.id}>
                        <td>{r.date}{r.time ? ` ${r.time}` : ''}</td><td>{r.bp}</td><td>{r.pr ? `PR ${r.pr}` : ''}{r.rr ? `${r.pr ? ' / ' : ''}RR ${r.rr}` : ''}</td><td>{r.temperature}</td><td>{r.purpose}</td><td>{r.height}</td><td>{r.weight}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">No medical records found.</div>
            )}
            <p className="notice">Demo only; these records are fictional.</p>
          </>
        )}
      </div>
    </section>
  );
}
