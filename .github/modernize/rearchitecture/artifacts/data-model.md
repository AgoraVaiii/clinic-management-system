# Data Model

- Staff: `staff_users` with username, BCrypt password hash, role, active and password-change state.
- Patients: `patients` and `patient_health_profiles`; patient identity is optionally identifier-based and linked by UUID.
- Requests: `consultation_requests` and `request_health_answers`; request status and tracking code identify patient submissions.
- Appointments: `appointments` link one request to an optional unscheduled/scheduled active clinical appointment.
- Visits: `clinical_visits` link one appointment to vitals, symptoms, diagnosis, treatment and routing state.
- Dental: `dental_examinations` and `tooth_findings` store examination results and marked teeth.
- Reporting/audit: `audit_logs` records workflow actions; read models join patients, requests, appointments and visits.
- Key relationships: patient to request (one-to-many), request to appointment (one-to-one), appointment to clinical visit (one-to-one), visit to dental examination (one-to-one), examination to tooth findings (one-to-many).
