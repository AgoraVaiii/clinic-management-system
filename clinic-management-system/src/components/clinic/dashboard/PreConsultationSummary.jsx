const LABELS = {
  faintingHistory: 'History of fainting',
  asthmaHistory: 'Diagnosed with asthma',
  medicalConditions: 'Medical conditions',
  maintenanceMedication: 'Maintenance medication',
  medicationDetails: 'Medication name(s)',
  hasFoodAllergy: 'Food allergies',
  hasMedicationAllergy: 'Medication allergies',
  allergyDetails: 'Allergy details',
  menstruationAge: 'Age at first menstruation',
  menstrualPain: 'Menstrual / abdominal pain',
  otherHealthInfo: 'Other health information',
};

/**
 * Health information the patient filled in on the /patient booking form.
 * Renders nothing for requests that have no pre-consultation answers (e.g. demo data).
 */
export default function PreConsultationSummary({ request }) {
  const info = request?.preConsultation;
  const answered = info ? Object.entries(LABELS).filter(([key]) => String(info[key] || '').trim()) : [];
  if (!answered.length) return null;
  return (
    <div className="concern">
      <h4>Pre-consultation Health Information (patient-reported)</h4>
      <div className="info-grid" style={{ marginTop: 10 }}>
        {answered.map(([key, label]) => (
          <div className="info-item" key={key}>
            <label>{label.toUpperCase()}</label>
            <p>{info[key]}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
