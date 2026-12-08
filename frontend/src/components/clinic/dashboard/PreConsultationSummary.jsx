const MEDICAL_LABELS = [
  'Any form of heart ailment',
  'Any form of bleeding disorder',
  'Psychiatric or mental disorder',
  'Chronic headaches, dizziness, vertigo',
  'Any form of breathing disorder',
  'Blackouts or fainting',
  'Stroke or hypertension',
  'Diabetes',
  'Epilepsy',
  'Skeletal, nerve, muscle disorder',
  'Eye or hearing problems',
  'Alcohol or drug dependency',
  'Hernia, hemorrhoids',
  'Others',
];
const HEALTH_LABELS = [
  'Asthma or history of asthma',
  'Known allergy',
  'Open or punctured wound',
  'Recently bitten by an animal',
  'Active infection',
  'Recently undergone surgery',
  'Recently hospitalized or visited a clinic',
  'Physiological or medical condition affecting safety',
  'Currently taking medications',
];

/**
 * Health information the patient filled in on the /patient booking form.
 * Renders nothing for requests that have no pre-consultation answers (e.g. demo data).
 */
export default function PreConsultationSummary({ request }) {
  const info = request?.preConsultation;
  if (!info) return null;
  const answered = [];
  MEDICAL_LABELS.forEach((label, i) => {
    const key = `diagnosis${i + 1}`;
    if (info[key]) answered.push([`${i + 1}. ${label}`, `${info[key]}${info[`${key}Remarks`] ? ` — ${info[`${key}Remarks`]}` : ''}`]);
  });
  HEALTH_LABELS.forEach((label, i) => {
    const key = `healthQuestion${i + 2}`;
    if (info[key]) answered.push([`${i + 2}. ${label}`, `${info[key]}${info[`${key}Remarks`] ? ` — ${info[`${key}Remarks`]}` : ''}`]);
  });
  [['Emergency name', 'emergencyName'], ['Emergency address', 'emergencyAddress'], ['Emergency landline', 'emergencyLandline'], ['Emergency mobile', 'emergencyMobile']].forEach(([label, key]) => {
    if (info[key]) answered.push([`11. ${label}`, info[key]]);
  });
  if (info.truthfulAnswers) answered.push(['12. Truthful answers', info.truthfulAnswers]);
  if (info.reportChanges) answered.push(['13. Will report health changes', info.reportChanges]);
  if (!answered.length) return null;
  return (
    <div className="concern">
      <h4>Pre-consultation Health Information (patient-reported)</h4>
      <div className="info-grid" style={{ marginTop: 10 }}>
        {answered.map(([label, value]) => (
          <div className="info-item" key={label}>
            <label>{label.toUpperCase()}</label>
            <p>{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
