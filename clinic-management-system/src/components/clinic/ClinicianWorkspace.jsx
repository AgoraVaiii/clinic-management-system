import { useState } from 'react';
import ClinicHeader from './layout/ClinicHeader';
import ViewNav from './layout/ViewNav';
import { CLINIC_VIEWS } from '../../constants/options';
import ConsultationDashboard from './dashboard/ConsultationDashboard';
import CensusLogs from './logs/CensusLogs';
import PatientLookup from './lookup/PatientLookup';
import DentalExamination from './dental/DentalExamination';

/**
 * Clinician workspace: header + view tabs + the active view.
 * Props: onChangePassword, onLogout (optional)
 */
export default function ClinicianWorkspace({ onChangePassword, onLogout, initialView = 'dashboard' }) {
  const [view, setView] = useState(initialView);
  const views = {
    dashboard: <ConsultationDashboard />,
    logs: <CensusLogs />,
    lookup: <PatientLookup />,
    dental: <DentalExamination />,
  };

  return (
    <div className="container">
      <ClinicHeader
        title="Clinic Management System"
        subtitle="Review student consultations and manage patient, census, and dental records."
        tag={CLINIC_VIEWS.find((v) => v.key === view)?.tag}
        onChangePassword={onChangePassword}
        onLogout={onLogout}
      />
      <ViewNav active={view} onChange={setView} />
      {views[view]}
    </div>
  );
}
