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
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState(null); // { id, type: 'request' | 'queue' }
  const selected = findDashboardItem(state, selection);
  const query = search.trim().toLowerCase();
  const matchesSearch = (item) =>
    !query || [item.name, item.studentId].some((value) => String(value || '').toLowerCase().includes(query));
  const requests = state.requests.filter(matchesSearch);
  const queue = state.queue.filter(matchesSearch);

  return (
    <section className="view">
      <div className="dashboard-search">
        <input
          type="search"
          aria-label="Search patients in requests and queue"
          placeholder="Search patients by name or ID"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <main className="dashboard">
        <Request
          items={requests}
          selectedId={selection?.type === 'request' ? selection.id : null}
          onSelect={(r) => setSelection({ id: r.id, type: 'request' })}
        />
        <Queue
          items={queue}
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
