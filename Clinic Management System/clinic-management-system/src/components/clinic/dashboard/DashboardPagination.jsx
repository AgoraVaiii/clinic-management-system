/** Previous / Next pager used by the Request and Queue panels. Hidden when there is one page. */
export default function DashboardPagination({ label, total, page, perPage, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  if (totalPages <= 1) return null;
  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, total);
  return (
    <div className="dashboard-pagination" aria-label={`${label} pagination`}>
      <span className="dashboard-page-info">Showing {start}-{end} of {total}</span>
      <div className="dashboard-page-actions">
        <button type="button" className="neutral" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label={`Previous ${label} page`}>
          Previous
        </button>
        <button type="button" className="neutral" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} aria-label={`Next ${label} page`}>
          Next
        </button>
      </div>
    </div>
  );
}
