import { useEffect, useState } from 'react';
import { useClinicState } from '../../../services/clinicStore';
import { findDashboardItem, getDemoClinicRequests } from '../../../services/clinicService';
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
  const [databaseQueue, setDatabaseQueue] = useState(null);
  const [queueError, setQueueError] = useState('');
  const [search, setSearch] = useControllableState(searchValue, onSearchChange, '');
  const [selection, setSelection] = useControllableState(selectionValue, onSelectionChange, null);
  const refreshDatabaseQueue = async () => {
    const result = await getDemoClinicRequests();
    if (result.ok) {
      setDatabaseQueue({ requests: result.requests || [], queue: result.queue || [] });
      setQueueError('');
    } else {
      setQueueError(result.error);
    }
  };
  useEffect(() => { void refreshDatabaseQueue(); }, []);

  const requestItems = databaseQueue?.requests ?? state.requests;
  const queueItems = databaseQueue?.queue ?? state.queue;
  const selected = databaseQueue
    ? selection && (selection.type === 'request' ? requestItems : queueItems).find((item) => item.id === selection.id)
    : findDashboardItem(state, selection);
  const query = search.trim().toLowerCase();
  const matchesSearch = (item) =>
    !query || [item.name, item.studentId].some((value) => String(value || '').toLowerCase().includes(query));
  const requests = requestItems.filter(matchesSearch);
  const queue = queueItems.filter(matchesSearch);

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
      <p className="notice" role="status">
        {databaseQueue
          ? 'Showing fictional requests loaded from Spring Boot and Supabase.'
          : queueError
            ? `Database queue unavailable: ${queueError}`
            : 'Loading requests from Spring Boot and Supabase…'}
      </p>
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
            selectedItem={databaseQueue ? selected || null : undefined}
            onDataChanged={refreshDatabaseQueue}
          />
          <StudentHistory student={selected} />
        </div>
      </main>
    </section>
  );
}
