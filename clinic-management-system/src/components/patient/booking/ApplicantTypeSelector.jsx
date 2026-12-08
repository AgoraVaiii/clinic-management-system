  const TYPES = [
  ['Student', 'Current student'],
  ['Guest', 'Parent, relative, visitor'],
  ['Faculty', 'School employee'],
];

/** Student / Guest / Faculty radio cards. Props: value, onChange(type) */
export default function ApplicantTypeSelector({ value, onChange }) {
  return (
    <>
      <div className="section-title">CHOOSE YOUR APPLICANT TYPE</div>
      <div className="person-types" role="group" aria-label="Applicant type">
        {TYPES.map(([type, description]) => (
          <label className="person-choice" key={type}>
            <input type="radio" name="visitorType" value={type} checked={value === type} onChange={() => onChange(type)} />
            <span className="person-content">
              <strong>{type}</strong>
              <small>{description}</small>
            </span>
          </label>
        ))}
      </div>
    </>
  );
}
