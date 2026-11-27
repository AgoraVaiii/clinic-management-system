import { useState } from 'react';
import { PatientScope } from '../components/common/Scopes';
import HomeChoices from '../components/patient/HomeChoices';
import BookingPanel from '../components/patient/booking/BookingPanel';
import StatusPanel from '../components/patient/status/StatusPanel';

/** Route: /patient — booking and appointment tracking for students, guests and faculty. */
export default function PatientPortal() {
  // panel: 'home' | 'booking' | 'viewing'
  const [panel, setPanel] = useState('home');
  const [statusCode, setStatusCode] = useState('');

  const go = (next, code = '') => {
    setStatusCode(code);
    setPanel(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <PatientScope>
      <main className="sheet">
        {panel === 'home' && <HomeChoices onBook={() => go('booking')} onTrack={() => go('viewing')} />}
        {panel === 'booking' && <BookingPanel onBack={() => go('home')} onViewStatus={(code) => go('viewing', code)} />}
        {panel === 'viewing' && <StatusPanel key={statusCode} initialCode={statusCode} onBack={() => go('home')} />}
        <div className="note">
          <strong>Demonstration only:</strong> This is the patient-facing prototype only; clinician review, diagnosis,
          vital signs, and appointment assignment belong in the clinician portal at <code>/clinic</code>. Requests are
          stored locally in this browser. Patient ID entry is captured for identification, but automatic retrieval of
          existing medical records requires backend integration. Cross-device synchronization and secure medical-record
          storage also require a protected backend. Use fictional/sample information only.
        </div>
      </main>
      <p className="footer">Patient Portal · Clinic Appointment Booking and Tracking</p>
    </PatientScope>
  );
}
