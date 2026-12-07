# Project Structure

- Project type: full-stack monorepo-style application with separate Spring Boot backend and Vite/React frontend.
- Backend: controller-oriented REST API under `backend/src/main/java/com/clinic/api/`; PostgreSQL Flyway migrations under `backend/src/main/resources/db/migration/`.
- Frontend: React 19 SPA under `clinic-management-system/src/`; routing in `App.jsx`, role pages under `pages/`, reusable UI under `components/clinic/` and `components/patient/`, state and API access under `services/`.
- Functional domains: patient booking and tracking, consultation requests and queue, clinical intake, doctor/dentist consultations, patient records, dental examinations, staff accounts, audit/report state.
- Shared layers: React external store and service helpers; Spring Security configuration and JDBC data access.
