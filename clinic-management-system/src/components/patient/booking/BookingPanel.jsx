import { useState } from 'react';
import BookingForm from './BookingForm';
import BookingSuccess from './BookingSuccess';

/** Booking page: title, form, then the success panel. Props: onBack, onViewStatus(code) */
export default function BookingPanel({ onBack, onViewStatus }) {
  const [submitted, setSubmitted] = useState(null);
  const [formKey, setFormKey] = useState(0);

  return (
    <section className="booking-panel" aria-labelledby="bookingTitle">
      {onBack && <button type="button" className="back" onClick={onBack}>← Back to choices</button>}
      <h2 id="bookingTitle">Book a Clinic Appointment</h2>
      <p className="subtitle">
        Complete your patient details and pre-consultation information before visiting the clinic. Clinic personnel
        will review your request and assign a schedule if accepted. Submitting a request does not confirm an appointment.
      </p>
      {submitted ? (
        <BookingSuccess
          request={submitted}
          onViewStatus={onViewStatus}
          onBookAgain={() => {
            setSubmitted(null);
            setFormKey((k) => k + 1);
          }}
        />
      ) : (
        <BookingForm
          key={formKey}
          onSubmitted={(request) => {
            setSubmitted(request);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}
    </section>
  );
}
