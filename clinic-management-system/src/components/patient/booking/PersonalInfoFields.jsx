const COURSES = [
  ['BSIT', 'BSIT – Information Technology'],
  ['BSBA', 'BSBA – Business Administration'],
  ['BSHM', 'BSHM – Hospitality Management'],
  ['BSED', 'BSED – Secondary Education'],
  ['BSCRIM', 'BSCRIM – Criminology'],
  ['BS Nursing', 'BS Nursing'],
  ['BS Psychology', 'BS Psychology'],
];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];
const RELATIONS = ['Parent / Guardian', 'Family Relative', 'Alumni', 'Visitor / Other'];

/**
 * Name + type-specific fields (student ID/course/year, faculty ID/department, guest relationship).
 * Props: values, setField(name, value)
 */
export default function PersonalInfoFields({ values, setField }) {
  const type = values.visitorType;
  const bind = (name) => ({ id: name, name, value: values[name], onChange: (e) => setField(name, e.target.value) });

  return (
    <>
      <div className="section-title">PERSONAL INFORMATION</div>
      <div className="grid">
        <div className="field wide">
          <label htmlFor="name">Full Name *</label>
          <input {...bind('name')} autoComplete="name" required maxLength={120} placeholder="Enter your complete name" />
        </div>

        {type === 'Student' && (
          <>
            <div className="field">
              <label htmlFor="studentId">Student ID Number *</label>
              <input {...bind('studentId')} maxLength={12} required pattern="\d{2}-\d{4}-\d{3}" placeholder="e.g. 22-1312-451" autoComplete="off" />
            </div>
            <div className="field">
              <label htmlFor="course">Course / Program *</label>
              <select {...bind('course')} required>
                <option value="">Select course</option>
                {COURSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="year">Year Level *</label>
              <select {...bind('year')} required>
                <option value="">Select year level</option>
                {YEARS.map((y) => <option key={y}>{y}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="classification">Student Classification</label>
              <select {...bind('classification')}>
                <option value="Not specified">Not specified</option>
                <option>NAS</option>
                <option>Non-NAS</option>
              </select>
              <span className="hint">Choose the classification provided by your school.</span>
            </div>
          </>
        )}

        {type === 'Faculty' && (
          <>
            <div className="field">
              <label htmlFor="facultyId">Faculty ID Number *</label>
              <input {...bind('facultyId')} maxLength={40} required placeholder="Enter your faculty ID" autoComplete="off" />
            </div>
            <div className="field">
              <label htmlFor="department">Department / Office (optional)</label>
              <input {...bind('department')} maxLength={100} placeholder="e.g. Faculty of Arts" />
            </div>
          </>
        )}

        {type === 'Guest' && (
          <div className="field">
            <label htmlFor="guestRelation">Relationship to School (optional)</label>
            <select {...bind('guestRelation')}>
              <option value="">Select relationship</option>
              {RELATIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
        )}
      </div>
    </>
  );
}
