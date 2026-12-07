import { useState } from 'react';
import { submitBooking } from '../../../services/clinicService';
import ApplicantTypeSelector from './ApplicantTypeSelector';
import PersonalInfoFields from './PersonalInfoFields';
import HealthInfoFields from './HealthInfoFields';
import ConsultationRequestFields from './ConsultationRequestFields';
import FirstVisitFields from './FirstVisitFields';
import Modal from '../../common/Modal';
import { EMPTY_BOOKING } from '../../../constants/options';

/**
 * The full booking form. On success calls onSubmitted(request) with the saved request
 * (its `externalRequestId` is the referral code).
 */
export default function BookingForm({ onSubmitted }) {
  const [values, setValues] = useState(EMPTY_BOOKING);
  const [error, setError] = useState('');
  const [recordWarning, setRecordWarning] = useState('');
  const setField = (name, value) => setValues((v) => ({ ...v, [name]: value }));
  const setFirstVisitField = (name, value) => setValues((v) => ({
    ...v,
    firstVisitProfile: { ...v.firstVisitProfile, [name]: value },
  }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    setError('');
    const result = await submitBooking(values);
    if (!result.ok) {
      if (result.error === 'No existing records found in the system.' ||
          result.error === 'Existing record found under this name.' ||
          result.error === 'Existing record found under this name and ID number.') {
        setRecordWarning(result.error);
        return;
      }
      return setError(result.error);
    }
    onSubmitted?.(result.request);
  }

  return (
    <form onSubmit={handleSubmit} onInvalidCapture={() => setError('Complete the highlighted fields before submitting.')}>
      <ApplicantTypeSelector value={values.visitorType} onChange={(t) => setField('visitorType', t)} />
      <PersonalInfoFields values={values} setField={setField} />
      <fieldset className="health-group clinic-visit-question">
        <legend>Previous clinic visits</legend>
        <label className="confirm-line">
          <input
            type="checkbox"
            checked={values.hasVisitedClinic}
            onChange={(e) => setField('hasVisitedClinic', e.target.checked)}
          />
          <span>I have visited the clinic for an appointment before.</span>
        </label>
        {!values.hasVisitedClinic && (
          <FirstVisitFields values={values.firstVisitProfile} setField={setFirstVisitField} />
        )}
      </fieldset>
      <HealthInfoFields values={values} setField={setField} />
      <ConsultationRequestFields values={values} setField={setField} />
      <label className="confirm-line">
        <input type="checkbox" required checked={values.confirmAccuracy} onChange={(e) => setField('confirmAccuracy', e.target.checked)} />
        <span>
          I confirm that the information provided is accurate and I will immediately inform the CIT University Medical
          Clinic of any changes in my health condition.
        </span>
      </label>
      <div className="actions">
        <button type="button" className="btn secondary" onClick={() => { setValues(EMPTY_BOOKING); setError(''); }}>Clear Form</button>
        <button type="submit" className="btn primary">Confirm &amp; Get Referral Code</button>
      </div>
      <p className="feedback" role="alert" aria-live="polite">{error}</p>
      <Modal open={!!recordWarning} onClose={() => setRecordWarning('')} className="narrow" labelledBy="recordWarningTitle">
        <h2 id="recordWarningTitle">Record Check</h2>
        <p>{recordWarning}</p>
        <div className="actions">
          <button type="button" className="btn primary" onClick={() => setRecordWarning('')}>OK</button>
        </div>
      </Modal>
    </form>
  );
}
