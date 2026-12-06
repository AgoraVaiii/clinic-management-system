import { useClinicState } from '../../../services/clinicStore';
import usePagedSelection from '../../../hooks/usePagedSelection';
import QueueCard from './QueueCard';
import DashboardPagination from './DashboardPagination';

/**
 * "ACCEPTED REQUESTS" panel: requests accepted for consultation.
 * Works on its own; inside ConsultationDashboard the parent controls the selection.
 * Props (all optional): selectedId, onSelect(queueItem), perPage
 */
export default function Queue({ selectedId, onSelect, perPage = 6, items }) {
  const state = useClinicState();
  const queue = items || state.queue;
  const { activeId, select, page, setPage, visible } = usePagedSelection(queue, perPage, selectedId, onSelect);

  return (
    <section className="panel" aria-label="Patients waiting for consultation">
      <div className="panel-title">
        ACCEPTED REQUESTS <span className="count">({queue.length})</span>
      </div>
      <div className="dashboard-list">
        {visible.length ? (
          visible.map((q) => <QueueCard key={q.id} item={q} active={q.id === activeId} onSelect={select} />)
        ) : (
          <div className="empty">No accepted requests yet.</div>
        )}
      </div>
      <DashboardPagination label="queue" total={queue.length} page={page} perPage={perPage} onPageChange={setPage} />
    </section>
  );
}
