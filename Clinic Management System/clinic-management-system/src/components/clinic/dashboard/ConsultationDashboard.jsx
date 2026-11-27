import { useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { findDashboardItem } from '../../../services/clinicService';
import Request from './Request';
import Queue from './Queue';
import AboutTheForms from './AboutTheForms';
import StudentHistory from './StudentHistory';

/**
 * Consultation Dashboard = Request + Queue + About the Forms + History of the Student.
 * The dashboard owns the current selection and passes it down to all four panels.
 */
export default function ConsultationDashboard() {
  const state = useClinicState();
  const [selection, setSelection] = useState(null); // { id, type: 'request' | 'queue' }
  const selected = findDashboardItem(state, selection);

  return (
    <section className="view">
      <main className="dashboard">
        <Request
          selectedId={selection?.type === 'request' ? selection.id : null}
          onSelect={(r) => setSelection({ id: r.id, type: 'request' })}
        />
        <Queue
          selectedId={selection?.type === 'queue' ? selection.id : null}
          onSelect={(q) => setSelection({ id: q.id, type: 'queue' })}
        />
        <div className="right-content">
          <AboutTheForms selection={selection} onSelectionChange={setSelection} />
          <StudentHistory student={selected} />
        </div>
      </main>
      <p className="notice">
        DEMO ONLY — All records are fictional. Changes use browser-only demo transactions and are saved in
        localStorage, which is not secure medical data storage. Never enter real patient or student health information.
      </p>
    </section>
  );
}
