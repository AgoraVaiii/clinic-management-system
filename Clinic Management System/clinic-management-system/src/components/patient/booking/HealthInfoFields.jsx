const YES_NO_UNSURE = ['Yes', 'No', 'Unsure'];

/** Pre-consultation health questions. Props: values, setField(name, value) */
export default function HealthInfoFields({ values, setField }) {
  const bind = (name) => ({ id: name, name, value: values[name], onChange: (e) => setField(name, e.target.value) });
  const answerSelect = (name, options = YES_NO_UNSURE) => (
    <select {...bind(name)}>
      <option value="">Select answer</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );

  return (
    <>
      <div className="section-title">PRE-CONSULTATION HEALTH INFORMATION</div>
      <p className="health-intro">
        These questions help clinic personnel prepare for your consultation and reduce repeated interviews at the
        clinic. Answer only what applies to you. The attending doctor determines the final clinical assessment and any
        additional questions.
      </p>

      <fieldset className="health-group">
        <legend>Medical history</legend>
        <div className="grid">
          <div className="field">
            <label htmlFor="faintingHistory">Have you experienced fainting before?</label>
            {answerSelect('faintingHistory')}
          </div>
          <div className="field">
            <label htmlFor="asthmaHistory">Have you been diagnosed with asthma?</label>
            {answerSelect('asthmaHistory')}
          </div>
          <div className="field wide">
            <label htmlFor="medicalConditions">Previous or existing medical conditions</label>
            <textarea {...bind('medicalConditions')} maxLength={1200} placeholder="List any known medical conditions, or write None if not applicable" />
          </div>
          <div className="field wide">
            <label htmlFor="maintenanceMedication">Are you currently taking maintenance medication?</label>
            {answerSelect('maintenanceMedication')}
          </div>
          <div className="field wide">
            <label htmlFor="medicationDetails">If yes, please provide the medication name(s), if known</label>
            <textarea {...bind('medicationDetails')} maxLength={1000} placeholder="Optional" />
          </div>
        </div>
      </fieldset>

      <fieldset className="health-group">
        <legend>Allergies</legend>
        <div className="grid">
          <div className="field">
            <label htmlFor="hasFoodAllergy">Do you have any food allergies?</label>
            {answerSelect('hasFoodAllergy')}
          </div>
          <div className="field">
            <label htmlFor="hasMedicationAllergy">Do you have any medication allergies?</label>
            {answerSelect('hasMedicationAllergy')}
          </div>
          <div className="field wide">
            <label htmlFor="allergyDetails">If yes, please identify the allergy and any known reaction</label>
            <textarea {...bind('allergyDetails')} maxLength={1200} placeholder="Optional; include food or medication name if known" />
          </div>
        </div>
      </fieldset>

      <fieldset className="health-group">
        <legend>Additional health questions</legend>
        <div className="grid">
          <div className="field">
            <label htmlFor="menstruationAge">If applicable: At what age did you first experience menstruation?</label>
            <input {...bind('menstruationAge')} maxLength={30} placeholder="Age or Not applicable" />
          </div>
          <div className="field">
            <label htmlFor="menstrualPain">If applicable: Do you experience lower abdominal or menstrual pain?</label>
            {answerSelect('menstrualPain', ['Yes', 'No', 'Not applicable', 'Prefer not to answer'])}
          </div>
          <div className="field wide">
            <label htmlFor="otherHealthInfo">Other health information you want clinic personnel to know (optional)</label>
            <textarea {...bind('otherHealthInfo')} maxLength={1500} placeholder="Share only information relevant to your consultation" />
          </div>
        </div>
      </fieldset>

      <div className="privacy-note">
        <strong>Privacy and prototype notice:</strong> Health information is sensitive. This demonstration stores
        submitted data only in this browser and does not provide secure medical-record storage or cross-device
        synchronization. Use fictional/sample information only until the system is connected to an approved,
        access-controlled backend.
      </div>
    </>
  );
}
