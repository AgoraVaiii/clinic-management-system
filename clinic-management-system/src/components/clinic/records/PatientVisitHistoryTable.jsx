const COLUMNS = [
  'Date', 'Time', 'Patient ID', 'Name', 'Program', 'Reason', 'Service', 'Category',
  'BP', 'Temperature', 'Height', 'Weight', 'Diagnosis', 'Physician', 'Assistance',
];

export default function PatientVisitHistoryTable({ records, patient }) {
  return (
    <div className="records-table-wrap visit-history-inline">
      <table className="records-table visit-history-table">
        <thead>
          <tr>{COLUMNS.map((column) => <th key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {records.length ? (
            records.map((record) => (
              <tr key={record.id}>
                <td>{record.date || 'Not recorded'}</td>
                <td>{record.time || 'Not recorded'}</td>
                <td>{record.studentId || patient.studentId}</td>
                <td>{record.name || patient.name}</td>
                <td>{record.course || patient.course || 'Not recorded'}</td>
                <td>{record.chiefComplaint || record.purpose || 'Not recorded'}</td>
                <td>{record.service || 'Not recorded'}</td>
                <td>{record.category || 'Unclassified'}</td>
                <td>{record.bp || 'Not recorded'}</td>
                <td>{record.temperature || 'Not recorded'}</td>
                <td>{record.height || 'Not recorded'}</td>
                <td>{record.weight || 'Not recorded'}</td>
                <td>{record.impression || record.diagnosis || 'Not recorded'}</td>
                <td>{record.doctor || record.physician || 'Not recorded'}</td>
                <td>{record.assistance || record.remarks || 'Not recorded'}</td>
              </tr>
            ))
          ) : (
            <tr><td colSpan={COLUMNS.length} className="empty">No visits recorded.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
