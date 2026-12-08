import { useClinicState } from '../../../services/clinicStore';
import { findDashboardItem } from '../../../services/clinicService';
import useControllableState from '../../../hooks/useControllableState';
import Request from './Request';
import Queue from './Queue';
import AboutTheForms from './AboutTheForms';
import StudentHistory from './StudentHistory';

/**
 * Consultation Dashboard = Request + Queue + About the Forms + History of the Student.
 * The dashboard owns the current selection and passes it down to all four panels.
 */
export default function ConsultationDashboard({
  search: searchValue,
  onSearchChange,
  selection: selectionValue,
  onSelectionChange,
  onOpenPatientRecords,
}) {
  const state = useClinicState();
  const [search, setSearch] = useControllableState(searchValue, onSearchChange, '');
  const [selection, setSelection] = useControllableState(selectionValue, onSelectionChange, null);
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
      <main className="dashboard consultation-dashboard">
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
          <AboutTheForms
            selection={selection}
            onSelectionChange={setSelection}
            onOpenPatientRecords={onOpenPatientRecords}
          />
          <StudentHistory student={selected} />
        </div>
      </main>
    </section>
  );
}
