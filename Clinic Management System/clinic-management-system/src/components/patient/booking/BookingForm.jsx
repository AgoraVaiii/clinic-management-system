import { useState } from 'react';
import { submitBooking } from '../../../services/clinicService';
import ApplicantTypeSelector from './ApplicantTypeSelector';
import PersonalInfoFields from './PersonalInfoFields';
import HealthInfoFields from './HealthInfoFields';
import ConsultationRequestFields from './ConsultationRequestFields';
import { EMPTY_BOOKING } from '../../../constants/options';

/**
 * The full booking form. On success calls onSubmitted(request) with the saved request
 * (its `externalRequestId` is the referral code).
 */
export default function BookingForm({ onSubmitted }) {
  const [values, setValues] = useState(EMPTY_BOOKING);
  const [error, setError] = useState('');
  const setField = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    setError('');
    const result = await submitBooking(values);
    if (!result.ok) return setError(result.error);
    onSubmitted?.(result.request);
  }

  return (
    <form onSubmit={handleSubmit}>
      <ApplicantTypeSelector value={values.visitorType} onChange={(t) => setField('visitorType', t)} />
      <PersonalInfoFields values={values} setField={setField} />
      <HealthInfoFields values={values} setField={setField} />
      <ConsultationRequestFields values={values} setField={setField} />
      <label className="confirm-line">
        <input type="checkbox" required checked={values.confirmAccuracy} onChange={(e) => setField('confirmAccuracy', e.target.checked)} />
        <span>
          I confirm that the information provided is accurate. I understand that my booking will be reviewed by clinic
          staff and that no schedule is guaranteed until my request is accepted.
        </span>
      </label>
      <div className="actions">
        <button type="button" className="btn secondary" onClick={() => { setValues(EMPTY_BOOKING); setError(''); }}>Clear Form</button>
        <button type="submit" className="btn primary">Confirm &amp; Get Referral Code</button>
      </div>
      <p className="feedback" role="alert" aria-live="polite">{error}</p>
    </form>
  );
}
