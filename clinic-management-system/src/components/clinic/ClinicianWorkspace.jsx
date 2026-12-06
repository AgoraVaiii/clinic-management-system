import { useState } from 'react';
import ClinicHeader from './layout/ClinicHeader';
import ViewNav from './layout/ViewNav';
import { CLINIC_VIEWS } from '../../constants/options';
import ConsultationDashboard from './dashboard/ConsultationDashboard';
import CensusLogs from './logs/CensusLogs';
import PatientLookup from './lookup/PatientLookup';
import DentalExamination from './dental/DentalExamination';
import MedicalRecords from './records/MedicalRecords';

/**
 * Clinician workspace: header + view tabs + the active view.
 * Props: onChangePassword, onLogout (optional)
 */
export default function ClinicianWorkspace({ onChangePassword, onLogout, initialView = 'dashboard' }) {
  const [view, setView] = useState(initialView);
  const [dashboardSearch, setDashboardSearch] = useState('');
  const [dashboardSelection, setDashboardSelection] = useState(null);
  const [lookupSearch, setLookupSearch] = useState('');
  const [lookupPickedId, setLookupPickedId] = useState(null);
  const openPatientRecords = (patient) => {
    setLookupSearch(patient.studentId);
    setLookupPickedId(patient.studentId);
    setView('lookup');
  };
  const views = {
    dashboard: (
      <ConsultationDashboard
        search={dashboardSearch}
        onSearchChange={setDashboardSearch}
        selection={dashboardSelection}
        onSelectionChange={setDashboardSelection}
        onOpenPatientRecords={openPatientRecords}
      />
    ),
    logs: <CensusLogs />,
    'medical-records': <MedicalRecords />,
    lookup: (
      <PatientLookup
        search={lookupSearch}
        onSearchChange={setLookupSearch}
        pickedId={lookupPickedId}
        onPickedIdChange={setLookupPickedId}
        allowAddVisit={false}
      />
    ),
    dental: <DentalExamination />,
  };

  return (
    <div className="container">
      <ClinicHeader
        title="Clinic Management System"
        subtitle="Review clinic requests and manage patient, visit-census, and dental records."
        tag={CLINIC_VIEWS.find((v) => v.key === view)?.tag}
        onChangePassword={onChangePassword}
        onLogout={onLogout}
      />
      <ViewNav active={view} onChange={setView} />
      {views[view]}
    </div>
  );
}
