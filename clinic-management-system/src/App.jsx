import { useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { refreshClinicState } from './services/clinicStore';
import { withLoading } from './services/loadingStore';
import LoadingOverlay from './components/common/LoadingOverlay';
import PatientPortal from './pages/PatientPortal';
import ClinicPortal from './pages/ClinicPortal';
import SamplePage from './pages/SamplePage';
import ComponentSandbox from './sandbox/ComponentSandbox';

function NotFound() {
  return (
    <div style={{ padding: 40, fontFamily: 'Arial, sans-serif' }}>
      <h1>Page not found</h1>
      <p>Go to the <Link to="/patient">patient portal</Link> or the <Link to="/clinic">clinic portal</Link>.</p>
    </div>
  );
}

/**
 * Routes
 *  /patient          patient booking & status tracking
 *  /clinic           staff login → clinician or admin workspace
 *  /sandbox/:name    preview one component on its own (testing only)
 *  /sample           blank page you edit to try a component (testing only)
 */
export default function App() {
  useEffect(() => { void withLoading('Loading clinic data...', refreshClinicState); }, []);
  return (
    <BrowserRouter>
      <LoadingOverlay />
      <Routes>
        <Route path="/" element={<Navigate to="/patient" replace />} />
        <Route path="/patient" element={<PatientPortal />} />
        <Route path="/clinic" element={<ClinicPortal />} />
        <Route path="/sandbox" element={<ComponentSandbox />} />
        <Route path="/sandbox/:name" element={<ComponentSandbox />} />
        <Route path="/sample" element={<SamplePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
