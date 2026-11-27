import StudentCard from './StudentCard';

/**
 * One confirmed appointment in the queue.
 * Props: item (queue object), active (bool), onSelect(item)
 */
export default function QueueCard({ item, active, onSelect }) {
  return <StudentCard item={item} active={active} onSelect={onSelect} statusLabel="Confirmed" statusClass="confirmed" />;
}
