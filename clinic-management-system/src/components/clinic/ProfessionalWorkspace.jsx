import { useState } from 'react';
import ClinicHeader from './layout/ClinicHeader';
import ViewNav from './layout/ViewNav';
import PatientLookup from './lookup/PatientLookup';
import DentalExamination from './dental/DentalExamination';
import SpecialistConsultations from './SpecialistConsultations';

const DOCTOR_VIEWS = [
  { key: 'consultations', label: 'Medical Consultations', tag: 'MEDICAL CONSULTATIONS' },
  { key: 'lookup', label: 'Patient Records Search', tag: 'PATIENT RECORDS SEARCH' },
];

const DENTIST_VIEWS = [
  { key: 'dental-consultations', label: 'Dental Consultations', tag: 'DENTAL CONSULTATIONS' },
  { key: 'dental', label: 'Dental Examination', tag: 'DENTAL EXAMINATION' },
  { key: 'lookup', label: 'Patient Records Search', tag: 'PATIENT RECORDS SEARCH' },
];

export default function ProfessionalWorkspace({ role, providerName, onChangePassword, onLogout }) {
  const isDentist = role === 'dentist';
  const availableViews = isDentist ? DENTIST_VIEWS : DOCTOR_VIEWS;
  const [view, setView] = useState(isDentist ? 'dental-consultations' : 'consultations');
  const [selectedConsultationId, setSelectedConsultationId] = useState(null);
  const [consultationSearch, setConsultationSearch] = useState('');
  const [dentalConsultationId, setDentalConsultationId] = useState(null);
  const [dentalPatientId, setDentalPatientId] = useState('');
  const [dentalConsultation, setDentalConsultation] = useState(null);
  const [lookupSearch, setLookupSearch] = useState('');
  const [lookupPickedId, setLookupPickedId] = useState(null);

  const openPatientRecords = (patient) => {
    setLookupSearch(patient.studentId);
    setLookupPickedId(patient.studentId);
    setView('lookup');
  };

  const openDentalConsultation = (consultation) => {
    setDentalConsultationId(consultation.id);
    setDentalPatientId(consultation.studentId);
    setDentalConsultation(consultation);
    setView('dental');
  };

  const clearDentalConsultation = () => {
    setSelectedConsultationId(null);
    setDentalConsultationId(null);
    setDentalPatientId('');
    setDentalConsultation(null);
    setView('dental-consultations');
  };

  let content;
  if (view === 'lookup') {
    content = (
      <PatientLookup
        search={lookupSearch}
        onSearchChange={setLookupSearch}
        pickedId={lookupPickedId}
        onPickedIdChange={setLookupPickedId}
        allowAddVisit={false}
      />
    );
  } else if (view === 'dental') {
    content = (
      <DentalExamination
        initialPatientId={dentalPatientId}
          initialConsultation={dentalConsultation}
        consultationId={dentalConsultationId}
        onRecordAdded={clearDentalConsultation}
      />
    );
  } else {
    content = (
      <SpecialistConsultations
        role={role}
        providerName={providerName}
        selectedId={selectedConsultationId}
        onSelect={setSelectedConsultationId}
        search={consultationSearch}
        onSearchChange={setConsultationSearch}
        onOpenDental={openDentalConsultation}
        onOpenPatientRecords={openPatientRecords}
      />
    );
  }

  return (
    <div className="container">
      <ClinicHeader
        title="Clinic Management System"
        subtitle={isDentist ? 'Review dental consultations and patient records.' : 'Complete medical consultations and review patient records.'}
        tag={availableViews.find((item) => item.key === view)?.tag}
        onChangePassword={onChangePassword}
        onLogout={onLogout}
      />
      <ViewNav active={view} onChange={setView} views={availableViews} />
      {content}
    </div>
  );
}
