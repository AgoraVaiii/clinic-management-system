import { useState } from 'react';
import VisitMetaDialog from './VisitMetaDialog';

const COLUMNS = [
  ['Date', 'date'], ['Time', 'time'], ['Patient ID', 'studentId'], ['Name', 'name'], ['Course / Department', 'course'],
  ['Reason', 'purpose'], ['Service', 'service'], ['Category', 'category'], ['BP', 'bp'], ['Temperature', 'temperature'],
  ['Height', 'height'], ['Weight', 'weight'], ['Diagnosis', 'diagnosis'], ['Physician', 'physician'], ['Assistance', 'assistance'],
];

/** Table of clinic visits with a "Document visit" button per row. Props: rows (medical records) */
export default function VisitTable({ rows }) {
  const [editing, setEditing] = useState(null);

  return (
    <div className="records-table-wrap">
      <table className="records-table">
        <thead>
          <tr>
            {COLUMNS.map(([label]) => <th key={label}>{label}</th>)}
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((r) => (
              <tr key={r.id}>
                {COLUMNS.map(([label, key]) => (
                  <td key={label}>{(key === 'category' ? r.category || 'Unclassified' : r[key]) || 'Not recorded'}</td>
                ))}
                <td><button type="button" className="neutral" onClick={() => setEditing(r)}>Document visit</button></td>
              </tr>
            ))
          ) : (
            <tr><td colSpan={COLUMNS.length + 1} className="empty">No visits recorded.</td></tr>
          )}
        </tbody>
      </table>
      <VisitMetaDialog open={!!editing} record={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
