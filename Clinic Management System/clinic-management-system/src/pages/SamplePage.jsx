/**
 * Route: /sample — a blank page for trying out components (testing only).
 *
 * Swap the import and the JSX below for whatever you want to test, e.g.
 *
 *   import ConsultationDashboard from '../components/clinic/dashboard/ConsultationDashboard';
 *   ...
 *   <ClinicScope><ConsultationDashboard /></ClinicScope>
 *
 * Use <ClinicScope> for clinic components and <PatientScope> for patient components so the
 * right styles apply.
 */
import { ClinicScope } from '../components/common/Scopes';
import Queue from '../components/clinic/dashboard/Queue';

export default function SamplePage() {
  return (
    <ClinicScope>
      <div style={{ maxWidth: 320 }}>
        <Queue />
      </div>
    </ClinicScope>
  );
}
