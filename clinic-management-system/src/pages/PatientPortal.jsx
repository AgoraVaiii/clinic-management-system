import { useState } from 'react';
import { PatientScope } from '../components/common/Scopes';
import HomeChoices from '../components/patient/HomeChoices';
import BookingPanel from '../components/patient/booking/BookingPanel';
import StatusPanel from '../components/patient/status/StatusPanel';

/** Route: /patient — clinic requests and request tracking for students, guests and faculty. */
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
      </main>
    </PatientScope>
  );
}
