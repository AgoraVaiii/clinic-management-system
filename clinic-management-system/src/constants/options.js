// Shared option lists and constants used by several components.

export const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];
export const COURSE_OPTIONS = ['BSIT', 'BSBA', 'BSHM', 'BSED', 'BSCRIM', 'BS Nursing', 'BS Psychology'];
export const COURSE_FILTERS = ['BSIT', 'BSBA', 'BSHM', 'BSED', 'BSCRIM'];

/** Clinician views in tab order. `tag` is shown in the header. */
export const CLINIC_VIEWS = [
  { key: 'dashboard', label: 'Consultation Dashboard', icon: '▦', tag: 'CLINIC DASHBOARD' },
  { key: 'history', label: 'Consultation History', icon: '◷', tag: 'CONSULTATION HISTORY' },
  { key: 'students', label: 'Students', tag: 'STUDENTS' },
  { key: 'logs', label: 'Census & Logs', tag: 'CENSUS & LOGS' },
  { key: 'lookup', label: 'Patient Lookup', tag: 'PATIENT LOOKUP' },
  { key: 'records', label: 'Student Medical Records', icon: '▤', tag: 'STUDENT RECORDS' },
  { key: 'dental', label: 'Dental Examination', tag: 'DENTAL EXAMINATION' },
];

/** Visit documentation (Census & Logs / Patient Lookup). */
export const SERVICE_TYPES = [
  'Medical consultation', 'Medical certificate issuance', 'Surveying', 'Wound dressing',
  'Laboratory result interpretation', 'Emergency assistance', 'Other',
];
export const CASE_CATEGORIES = ['Dog bite', 'Influenza', 'Psychological concern', 'Emergency assistance', 'Other'];

/** Patient medical history fields (Patient Lookup). */
export const PROFILE_FIELDS = {
  history: 'Past medical history',
  allergies: 'Food / medication allergies',
  medications: 'Maintenance medications',
  fainting: 'History of fainting',
  asthma: 'Asthma',
  menarche: 'Age at first menstruation',
  menstrualPain: 'Lower abdominal / menstrual pain',
};

/** Services a patient can request on /patient. */
export const BOOKING_SERVICE_OPTIONS = [
  'Medical consultation',
  'Dental consultation',
  'Medical certificate',
  'Wound dressing / injury care',
  'Laboratory result interpretation',
  'Other clinic service',
];

/** Empty booking form values. */
export const EMPTY_BOOKING = {
  visitorType: 'Student',
  name: '', studentId: '', facultyId: '', guestRelation: '', department: '',
  course: '', year: '', classification: 'Not specified',
  faintingHistory: '', asthmaHistory: '', medicalConditions: '', maintenanceMedication: '', medicationDetails: '',
  hasFoodAllergy: '', hasMedicationAllergy: '', allergyDetails: '', menstruationAge: '', menstrualPain: '', otherHealthInfo: '',
  serviceType: '', concern: '', details: '',
  confirmAccuracy: false,
};
