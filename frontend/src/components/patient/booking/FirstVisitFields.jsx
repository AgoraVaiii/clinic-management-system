import { CIVIL_STATUS_OPTIONS, SEX_OPTIONS } from '../../../constants/options';

const FIRST_VISIT_FIELDS = [
  ['address', 'Address', 'text'],
  ['birthdate', 'Birthdate', 'date'],
  ['age', 'Age', 'number'],
  ['status', 'Status', 'select', CIVIL_STATUS_OPTIONS],
  ['sex', 'Sex', 'select', SEX_OPTIONS],
  ['bloodType', 'Blood type', 'text'],
  ['immunization', 'Immunization', 'textarea'],
];

export default function FirstVisitFields({ values, setField }) {
  return (
    <fieldset className="health-group first-visit-fields">
      <legend>First-visit health information</legend>
      <p className="hint">Height, weight, BMI, medical history, procedures, medications, and immunization date are recorded by clinic personnel. Emergency contact details, including the relationship, are requested below.</p>
      <div className="grid">
        {FIRST_VISIT_FIELDS.map(([key, label, type, options]) => (
          <div className={`field ${['address', 'immunization'].includes(key) ? 'wide' : ''}`} key={key}>
            <label htmlFor={`firstVisit-${key}`}>{label} *</label>
            {type === 'textarea' ? (
              <textarea
                id={`firstVisit-${key}`}
                value={values[key] || ''}
                onChange={(e) => setField(key, e.target.value)}
                maxLength={1000}
                required
              />
            ) : type === 'select' ? (
              <select
                id={`firstVisit-${key}`}
                value={values[key] || ''}
                onChange={(e) => setField(key, e.target.value)}
                required
              >
                <option value="">Select {label.toLowerCase()}</option>
                {options.map((option) => <option key={option}>{option}</option>)}
              </select>
            ) : (
              <input
                id={`firstVisit-${key}`}
                type={type}
                value={values[key] || ''}
                onChange={(e) => setField(key, e.target.value)}
                min={type === 'number' ? '0' : undefined}
                max={type === 'number' ? '130' : undefined}
                step={type === 'number' ? 'any' : undefined}
                maxLength={key === 'bloodType' ? 50 : type === 'text' ? 250 : undefined}
                required
              />
            )}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
