import { CLINIC_VIEWS } from '../../../constants/options';

/** Tab buttons for switching clinician views. Props: active, onChange(key) */
export default function ViewNav({ active, onChange, views = CLINIC_VIEWS }) {
  return (
    <nav className="view-nav no-print" aria-label="Clinic system views">
      {views.map((v) => (
        <button key={v.key} type="button" className={`view-btn ${active === v.key ? 'active' : ''}`} aria-current={active === v.key ? 'page' : undefined} onClick={() => onChange(v.key)}>
          {v.icon && <span aria-hidden="true">{v.icon} </span>}
          {v.label}
        </button>
      ))}
    </nav>
  );
}
