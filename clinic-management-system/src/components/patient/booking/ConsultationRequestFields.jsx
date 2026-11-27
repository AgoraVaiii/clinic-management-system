import { BOOKING_SERVICE_OPTIONS } from '../../../constants/options';

/** Service type, concern and details. Props: values, setField(name, value) */
export default function ConsultationRequestFields({ values, setField }) {
  const bind = (name) => ({ id: name, name, value: values[name], onChange: (e) => setField(name, e.target.value) });

  return (
    <>
      <div className="section-title">CONSULTATION REQUEST</div>
      <div className="grid">
        <div className="field wide">
          <label htmlFor="serviceType">Type of clinic service *</label>
          <select {...bind('serviceType')} required>
            <option value="">Select service</option>
            {BOOKING_SERVICE_OPTIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="field wide">
          <label htmlFor="concern">Purpose / Nature of Concern *</label>
          <input {...bind('concern')} maxLength={250} required placeholder="e.g. General checkup, headache, medical consultation" />
        </div>
        <div className="field wide">
          <label htmlFor="details">Additional Details (optional)</label>
          <textarea {...bind('details')} maxLength={1500} placeholder="Briefly describe the reason for your visit or the service you need." />
        </div>
      </div>
    </>
  );
}
