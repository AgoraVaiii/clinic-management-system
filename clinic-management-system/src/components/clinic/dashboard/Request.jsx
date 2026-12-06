import { useClinicState } from '../../../services/clinicStore';
import usePagedSelection from '../../../hooks/usePagedSelection';
import RequestCard from './RequestCard';
import DashboardPagination from './DashboardPagination';

/**
 * "PENDING REQUESTS" panel: requests awaiting acceptance.
 * Works on its own; inside ConsultationDashboard the parent controls the selection.
 * Props (all optional): selectedId, onSelect(request), perPage
 */
export default function Request({ selectedId, onSelect, perPage = 6, items }) {
  const state = useClinicState();
  const requests = items || state.requests;
  const { activeId, select, page, setPage, visible } = usePagedSelection(requests, perPage, selectedId, onSelect);

  return (
    <section className="panel" aria-label="Pending requests">
      <div className="panel-title">
        <span>PENDING REQUESTS <span className="count">({requests.length})</span></span>
      </div>
      <div className="dashboard-list">
        {visible.length ? (
          visible.map((r) => <RequestCard key={r.id} item={r} active={r.id === activeId} onSelect={select} />)
        ) : (
          <div className="empty">No pending requests.</div>
        )}
      </div>
      <DashboardPagination label="request" total={requests.length} page={page} perPage={perPage} onPageChange={setPage} />
    </section>
  );
}
