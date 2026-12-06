import { useClinicState } from '../../../services/clinicStore';
import { getStudentRecords } from '../../../services/clinicService';
import PatientVisitHistoryTable from '../records/PatientVisitHistoryTable';

/**
 * "PATIENT & PRE-CONSULTATION INFORMATION" panel: patient details and medical records.
 * Props: student — a request or queue item, or null.
 */
export default function StudentHistory({ student }) {
  const state = useClinicState();
  const records = student ? getStudentRecords(state, student.studentId) : [];
  const visitorType = student?.visitorType || 'Student';

  return (
    <section className="panel" aria-label="Selected patient's information and medical records">
      <div className="panel-title">PATIENT &amp; PRE-CONSULTATION INFORMATION</div>
      <div className="section-content">
        {!student ? (
          <div className="empty">Patient information and medical records will appear here.</div>
        ) : (
          <>
            <div className="info-grid">
              {[
                ['PATIENT NAME', student.name],
                ['PATIENT ID', student.studentId],
                ['APPLICANT TYPE', visitorType],
                ...(visitorType === 'Student'
                  ? [['COURSE / PROGRAM', student.course], ['YEAR LEVEL', student.year]]
                  : visitorType === 'Faculty'
                    ? [['DEPARTMENT / OFFICE', student.department || student.course]]
                    : visitorType === 'Guest'
                      ? [['RELATIONSHIP TO SCHOOL', student.guestRelation]]
                      : []),
              ].map(([label, value]) => (
                <div className="info-item" key={label}>
                  <label>{label}</label>
                  <p>{value || 'Not recorded'}</p>
                </div>
              ))}
            </div>
            <h3 className="history-heading">Individual medical visit history</h3>
            <PatientVisitHistoryTable records={records} patient={student} />
          </>
        )}
      </div>
    </section>
  );
}
