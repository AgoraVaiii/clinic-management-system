/**
 * Every component that can be previewed on its own at /sandbox/<name>.
 * To add one: import it and add an entry { name, side, note, render }.
 */

import ConsultationDashboard from '../components/clinic/dashboard/ConsultationDashboard';
import Request from '../components/clinic/dashboard/Request';
import RequestCard from '../components/clinic/dashboard/RequestCard';
import Queue from '../components/clinic/dashboard/Queue';
import QueueCard from '../components/clinic/dashboard/QueueCard';
import ConsultationHistory from '../components/clinic/history/ConsultationHistory';
import MedicalRecords from '../components/clinic/records/MedicalRecords';
import RecordDialog from '../components/clinic/records/RecordDialog';
import StudentDirectory from '../components/clinic/students/StudentDirectory';
import StudentDialog from '../components/clinic/students/StudentDialog';
import CensusLogs from '../components/clinic/logs/CensusLogs';
import PatientLookup from '../components/clinic/lookup/PatientLookup';
import DentalExamination from '../components/clinic/dental/DentalExamination';
import ClinicianWorkspace from '../components/clinic/ClinicianWorkspace';
import ClinicHeader from '../components/clinic/layout/ClinicHeader';
import LoginScreen from '../components/clinic/auth/LoginScreen';
import ChangePasswordDialog from '../components/clinic/auth/ChangePasswordDialog';
import AdminDashboard from '../components/clinic/admin/AdminDashboard';
import StaffCreateForm from '../components/clinic/admin/StaffCreateForm';
import StaffTable from '../components/clinic/admin/StaffTable';

import HomeChoices from '../components/patient/HomeChoices';
import BookingPanel from '../components/patient/booking/BookingPanel';
import BookingForm from '../components/patient/booking/BookingForm';
import BookingSuccess from '../components/patient/booking/BookingSuccess';
import PersonalInfoFields from '../components/patient/booking/PersonalInfoFields';
import HealthInfoFields from '../components/patient/booking/HealthInfoFields';
import ConsultationRequestFields from '../components/patient/booking/ConsultationRequestFields';
import StatusPanel from '../components/patient/status/StatusPanel';
import StatusLookup from '../components/patient/status/StatusLookup';
import StatusResult from '../components/patient/status/StatusResult';
import {
  CardPreview, AboutTheFormsPreview, StudentHistoryPreview, DialogPreview,
  VisitTablePreview, ViewNavPreview, FieldsPreview, ApplicantTypePreview,
} from './previews';

const SAMPLE_BOOKING = {
  externalRequestId: 'CLN-SAMPLE0000000000',
  visitorType: 'Student',
  name: 'Sample Student',
  submittedAt: new Date().toISOString(),
};

// ---- the registry

export const SANDBOX_COMPONENTS = [
  // Clinic — Consultation Dashboard and its parts
  { name: 'ConsultationDashboard', side: 'clinic', render: () => <ConsultationDashboard /> },
  { name: 'Request', side: 'clinic', render: () => <div style={{ maxWidth: 260 }}><Request /></div> },
  { name: 'RequestCard', side: 'clinic', render: () => <CardPreview Card={RequestCard} list="requests" /> },
  { name: 'Queue', side: 'clinic', render: () => <div style={{ maxWidth: 300 }}><Queue /></div> },
  { name: 'QueueCard', side: 'clinic', render: () => <CardPreview Card={QueueCard} list="queue" /> },
  { name: 'AboutTheForms', side: 'clinic', note: 'Shows the first pending request.', render: () => <AboutTheFormsPreview /> },
  { name: 'StudentHistory', side: 'clinic', note: 'Shows the first pending request’s student.', render: () => <StudentHistoryPreview /> },
  // Clinic — other views
  { name: 'ConsultationHistory', side: 'clinic', render: () => <ConsultationHistory /> },
  { name: 'MedicalRecords', side: 'clinic', render: () => <MedicalRecords /> },
  { name: 'RecordDialog', side: 'clinic', render: () => <DialogPreview label="Open Add Medical Record" render={(p) => <RecordDialog {...p} mode="create" />} /> },
  { name: 'StudentDirectory', side: 'clinic', render: () => <StudentDirectory onViewRecords={(id) => alert(`View records for ${id}`)} /> },
  { name: 'StudentDialog', side: 'clinic', render: () => <DialogPreview label="Open Add Student" render={(p) => <StudentDialog {...p} />} /> },
  { name: 'CensusLogs', side: 'clinic', render: () => <CensusLogs /> },
  { name: 'VisitTable', side: 'clinic', note: 'First five medical records.', render: () => <VisitTablePreview /> },
  { name: 'PatientLookup', side: 'clinic', note: 'Try searching "23-0012-501" or "Cruz".', render: () => <PatientLookup /> },
  { name: 'DentalExamination', side: 'clinic', render: () => <DentalExamination /> },
  // Clinic — layout, auth, admin
  { name: 'ClinicianWorkspace', side: 'clinic', note: 'Full clinician screen without the login gate.', render: () => <ClinicianWorkspace /> },
  { name: 'ClinicHeader', side: 'clinic', render: () => <ClinicHeader title="Clinic Management System" subtitle="Header preview" tag="CLINIC DASHBOARD" onLogout={() => alert('Log out clicked')} /> },
  { name: 'ViewNav', side: 'clinic', render: () => <ViewNavPreview /> },
  { name: 'LoginScreen', side: 'clinic', note: 'Signing in here starts a session; open /clinic afterwards.', render: () => <LoginScreen onLoggedIn={() => alert('Signed in')} /> },
  { name: 'ChangePasswordDialog', side: 'clinic', note: 'Needs a signed-in session to save.', render: () => <DialogPreview label="Open Change Password" render={(p) => <ChangePasswordDialog {...p} />} /> },
  { name: 'AdminDashboard', side: 'clinic', note: 'Creating/resetting accounts requires signing in as admin first.', render: () => <AdminDashboard /> },
  { name: 'StaffCreateForm', side: 'clinic', note: 'Requires an admin session to save.', render: () => <div style={{ maxWidth: 340 }}><StaffCreateForm /></div> },
  { name: 'StaffTable', side: 'clinic', note: 'Requires an admin session to reset.', render: () => <StaffTable /> },

  // Patient
  { name: 'HomeChoices', side: 'patient', render: () => <HomeChoices onBook={() => alert('Book Now')} onTrack={() => alert('Check Status')} /> },
  { name: 'BookingPanel', side: 'patient', render: () => <BookingPanel onViewStatus={(code) => alert(`View status for ${code}`)} /> },
  { name: 'BookingForm', side: 'patient', note: 'Submitting really creates a pending request.', render: () => <div className="booking-panel"><BookingForm onSubmitted={(r) => alert(`Referral code: ${r.externalRequestId}`)} /></div> },
  { name: 'ApplicantTypeSelector', side: 'patient', render: () => <div className="booking-panel"><ApplicantTypePreview /></div> },
  { name: 'PersonalInfoFields', side: 'patient', render: () => <div className="booking-panel"><FieldsPreview Fields={PersonalInfoFields} /></div> },
  { name: 'HealthInfoFields', side: 'patient', render: () => <div className="booking-panel"><FieldsPreview Fields={HealthInfoFields} /></div> },
  { name: 'ConsultationRequestFields', side: 'patient', render: () => <div className="booking-panel"><FieldsPreview Fields={ConsultationRequestFields} /></div> },
  { name: 'BookingSuccess', side: 'patient', render: () => <div className="booking-panel"><BookingSuccess request={SAMPLE_BOOKING} onViewStatus={(c) => alert(c)} onBookAgain={() => alert('Book again')} /></div> },
  { name: 'StatusPanel', side: 'patient', render: () => <StatusPanel /> },
  { name: 'StatusLookup', side: 'patient', render: () => <div className="viewing-panel"><StatusLookup /></div> },
  { name: 'StatusResult', side: 'patient', note: 'Invalid-code state.', render: () => <div className="viewing-panel"><StatusResult found={null} /></div> },
];
