import StudentCard from './StudentCard';

/**
 * One pending consultation request.
 * Props: item (request object), active (bool), onSelect(item)
 */
export default function RequestCard({ item, active, onSelect }) {
  return <StudentCard item={item} active={active} onSelect={onSelect} statusLabel="Pending" />;
}
