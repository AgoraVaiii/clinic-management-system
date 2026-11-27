import { useState } from 'react';
import ClinicHeader from './layout/ClinicHeader';
import ViewNav from './layout/ViewNav';
import { CLINIC_VIEWS } from '../../constants/options';
import ConsultationDashboard from './dashboard/ConsultationDashboard';
import ConsultationHistory from './history/ConsultationHistory';
import StudentDirectory from './students/StudentDirectory';
import CensusLogs from './logs/CensusLogs';
import PatientLookup from './lookup/PatientLookup';
import MedicalRecords from './records/MedicalRecords';
import DentalExamination from './dental/DentalExamination';

/**
 * Clinician workspace: header + view tabs + the active view.
 * Props: onChangePassword, onLogout (optional)
 */
export default function ClinicianWorkspace({ onChangePassword, onLogout, initialView = 'dashboard' }) {
  const [view, setView] = useState(initialView);
  // "View records" in Students opens Medical Records already searched by student ID.
  const [recordsSearch, setRecordsSearch] = useState({ value: '', key: 0 });

  const openRecordsFor = (studentId) => {
    setRecordsSearch((s) => ({ value: studentId, key: s.key + 1 }));
    setView('records');
  };

  const views = {
    dashboard: <ConsultationDashboard />,
    history: <ConsultationHistory />,
    students: <StudentDirectory onViewRecords={openRecordsFor} />,
    logs: <CensusLogs />,
    lookup: <PatientLookup />,
    records: <MedicalRecords key={recordsSearch.key} initialSearch={recordsSearch.value} />,
    dental: <DentalExamination />,
  };

  return (
    <div className="container">
      <ClinicHeader
        title="Clinic Management System"
        subtitle="Review student consultation requests, assign appointments, and manage medical history."
        tag={CLINIC_VIEWS.find((v) => v.key === view)?.tag}
        onChangePassword={onChangePassword}
        onLogout={onLogout}
      />
      <ViewNav active={view} onChange={setView} />
      {views[view]}
    </div>
  );
}
