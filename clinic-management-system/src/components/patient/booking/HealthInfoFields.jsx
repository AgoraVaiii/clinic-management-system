const MEDICAL_CONDITIONS = [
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
  'Others (please state under remarks)',
];

const OTHER_QUESTIONS = [
  'I am asthmatic or I have history of asthma.',
  'I have a known allergy.',
  'I have an open wound or punctured wound that is not conspicuous unless closely examined.',
  'I have been recently bitten by an animal.',
  'I have an active infection.',
  'I have recently undergone surgery.',
  'I had recently been confined to a hospital or required to visit a medical clinic.',
  'I have knowledge of a physiological or medical condition that may affect my safety or others.',
  'I am presently taking medications.',
];

export default function HealthInfoFields({ values, setField }) {
  const bind = (name) => ({ id: name, name, value: values[name] || '', onChange: (e) => setField(name, e.target.value) });
  const bindDigits = (name) => ({
    id: name,
    name,
    type: 'tel',
    inputMode: 'numeric',
    pattern: '[0-9]*',
    maxLength: 15,
    value: values[name] || '',
    onChange: (event) => {
      if (/^\d*$/.test(event.target.value)) setField(name, event.target.value);
    },
  });
  const answerCheckbox = (name, question) => (
    <label className="health-answer">
      <input
        id={name}
        name={name}
        type="checkbox"
        aria-label={`Yes: ${question}`}
        checked={values[name] === 'Yes'}
        onChange={(event) => setField(name, event.target.checked ? 'Yes' : 'No')}
      />
      <span>Yes</span>
    </label>
  );
  const confirmationCheckbox = (name) => (
    <input
      id={name}
      name={name}
      type="checkbox"
      required
      checked={values[name] === 'Yes'}
      onChange={(event) => setField(name, event.target.checked ? 'Yes' : '')}
    />
  );

  return (
    <>
      <div className="section-title">TO BE FILLED OUT BY THE PATIENT</div>
      <p className="health-intro">
        Check Yes for any item that applies; leave it unchecked for No. Please answer honestly as the basis for your
        medical clearance. For details such as allergens, medications, surgery, or animal bite date, add the information
        in Remarks.
      </p>
      <fieldset className="health-group">
        <legend>1. Previous diagnosis</legend>
        <div className="student-question-list">
          {MEDICAL_CONDITIONS.map((question, index) => {
            const key = `diagnosis${index + 1}`;
            return (
              <div className="student-question" key={key}>
                <span>{question}</span>
                {answerCheckbox(key, question)}
                <input {...bind(`${key}Remarks`)} maxLength={500} placeholder="Remarks" />
              </div>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="health-group">
        <legend>Additional medical questions</legend>
        <div className="student-question-list">
          {OTHER_QUESTIONS.map((question, index) => {
            const key = `healthQuestion${index + 2}`;
            return (
              <div className="student-question" key={key}>
                <span>{index + 2}. {question}</span>
                {answerCheckbox(key, question)}
                <input {...bind(`${key}Remarks`)} maxLength={500} placeholder="Remarks" />
              </div>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="health-group">
        <legend>11. In case of emergency, please contact</legend>
        <div className="grid">
          <div className="field"><label htmlFor="emergencyName">Name</label><input {...bind('emergencyName')} maxLength={120} required /></div>
          <div className="field">
            <label htmlFor="emergencyRelation">Relationship to patient *</label>
            <select {...bind('emergencyRelation')} required>
              <option value="">Select relationship</option>
              {['Mother', 'Father', 'Sibling', 'Relative', 'Guardian', 'Other'].map((relation) => (
                <option key={relation}>{relation}</option>
              ))}
            </select>
          </div>
          <div className="field"><label htmlFor="emergencyAddress">Address</label><input {...bind('emergencyAddress')} maxLength={250} required /></div>
          <div className="field"><label htmlFor="emergencyLandline">Landline Number</label><input {...bindDigits('emergencyLandline')} /></div>
          <div className="field"><label htmlFor="emergencyMobile">Mobile Number</label><input {...bindDigits('emergencyMobile')} required /></div>
        </div>
      </fieldset>
      <fieldset className="health-group">
        <legend>12–13. Confirmation</legend>
        <div className="confirmation-list">
          <label className="confirm-line confirmation-item">
            {confirmationCheckbox('truthfulAnswers')}
            <span>12. I answered truthfully and withheld no relevant medical information.</span>
          </label>
          <label className="confirm-line confirmation-item">
            {confirmationCheckbox('reportChanges')}
            <span>13. I will inform the CIT University Medical Clinic of any changes in my health.</span>
          </label>
        </div>
      </fieldset>
    </>
  );
}
