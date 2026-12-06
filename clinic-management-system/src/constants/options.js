// Shared option lists and constants used by several components.

export const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];
export const COURSE_OPTIONS = ['BSIT', 'BSBA', 'BSHM', 'BSED', 'BSCRIM', 'BS Nursing', 'BS Psychology'];
export const COURSE_FILTERS = ['BSIT', 'BSBA', 'BSHM', 'BSED', 'BSCRIM', 'BS Information Technology', 'BS Business Administration', 'BS Hospitality Management', 'BS Criminology', 'BS Nursing', 'BS Psychology'];

/** Clinician views in tab order. `tag` is shown in the header. */
export const CLINIC_VIEWS = [
  { key: 'dashboard', label: 'Consultation Dashboard', icon: '▦', tag: 'CLINIC DASHBOARD' },
  { key: 'logs', label: 'Clinic Census & Visit Logs', tag: 'CLINIC CENSUS & VISIT LOGS' },
  { key: 'medical-records', label: 'Student Medical Records', tag: 'STUDENT MEDICAL RECORDS' },
  { key: 'lookup', label: 'Patient Records Search', tag: 'PATIENT RECORDS SEARCH' },
];

/** Visit documentation (Clinic Census & Visit Logs / Patient Records Search). */
export const SERVICE_TYPES = [
  'Medical consultation', 'Medical certificate issuance', 'Surveying', 'Wound dressing',
  'Laboratory result interpretation', 'Emergency assistance', 'Other',
];
export const CASE_CATEGORIES = ['Dog bite', 'Influenza', 'Psychological concern', 'Emergency assistance', 'Other'];

/** Patient medical history fields (Patient Records Search). */
export const PROFILE_FIELDS = {
  age: 'Age',
  address: 'Address',
  birthdate: 'Birthdate',
  courseYear: 'Course and year',
  status: 'Status',
  sex: 'Sex',
  height: 'Height',
  weight: 'Weight',
  bmi: 'BMI',
  bloodType: 'Blood type',
  medicalHistory: 'Medical history',
  maintenanceMedications: 'Maintenance medications',
  hospitalization: 'Hospitalization / surgical procedure',
  immunization: 'Immunization',
  immunizationDate: 'Date given',
  emergencyName: 'Emergency contact person',
  emergencyRelation: 'Emergency contact relation',
  emergencyNumber: 'Emergency contact number',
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

const HEALTH_ANSWER_DEFAULTS = Object.fromEntries([
  ...Array.from({ length: 14 }, (_, index) => [`diagnosis${index + 1}`, 'No']),
  ...Array.from({ length: 9 }, (_, index) => [`healthQuestion${index + 2}`, 'No']),
]);

/** Empty booking form values. */
export const EMPTY_BOOKING = {
  visitorType: 'Student',
  name: '', studentId: '', facultyId: '', guestRelation: '', department: '',
  course: '', year: '',
  hasVisitedClinic: false,
  emergencyRelation: '',
  ...HEALTH_ANSWER_DEFAULTS,
  truthfulAnswers: '',
  reportChanges: '',
  firstVisitProfile: {
    address: '', birthdate: '', age: '', status: '', sex: '', bloodType: '',
    immunization: '',
  },
  faintingHistory: '', asthmaHistory: '', medicalConditions: '', maintenanceMedication: '', medicationDetails: '',
  hasFoodAllergy: '', hasMedicationAllergy: '', allergyDetails: '', menstruationAge: '', menstrualPain: '', otherHealthInfo: '',
  serviceType: '', concern: '', details: '',
  confirmAccuracy: false,
};
