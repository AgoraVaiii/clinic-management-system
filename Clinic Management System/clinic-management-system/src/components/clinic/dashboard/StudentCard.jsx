/** Clickable card shared by RequestCard and QueueCard. */
export default function StudentCard({ item, active = false, statusLabel, statusClass = '', onSelect }) {
  const select = () => onSelect?.(item);
  return (
    <div
      className={`student-card ${active ? 'active' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={active}
      onClick={select}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select();
        }
      }}
    >
      <h3>{item.name}</h3>
      <p>{item.course}</p>
      <span className={`status ${statusClass}`}>{statusLabel}</span>
    </div>
  );
}
