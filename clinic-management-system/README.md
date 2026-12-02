# Clinic Management System (React prototype)

React + Vite conversion of `PATIENT SIDE.html` and `CLINICIAN AND ADMIN PORTAL.html`.

> **Prototype only.** Without backend configuration, data is saved in this browser. With the Spring API configured, shared clinic state is stored in Supabase. Staff sign-in remains a demo and the app is not ready for real patient information.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run lint
```

## Routes

| URL | What it shows |
| --- | --- |
| `/patient` | Patient portal: book an appointment, check status with a referral code |
| `/clinic` | Staff login, then the clinician workspace or the admin dashboard (based on role) |
| `/sandbox/<Component>` | One component on its own, e.g. `/sandbox/Queue`, `/sandbox/QueueCard` (testing only) |
| `/sample` | A blank page you edit to try any component (testing only) |

Demo staff accounts: `admin` / `123456` and `clinician` / `123456`.

`/patient` and `/clinic` share one data store, so a booking made on `/patient` shows up in the
clinician's **Request** list, and confirming it there changes the patient's status to *Accepted*.
Open both in two tabs and they stay in sync.

## Using a component on its own

Every component reads data through `useClinicState()`, so it works anywhere with no props or
providers. Wrap it in `ClinicScope` or `PatientScope` so its styles apply:

```jsx
import { ClinicScope } from '../components/common/Scopes';
import Queue from '../components/clinic/dashboard/Queue';

<ClinicScope><Queue /></ClinicScope>
```

Edit `src/pages/SamplePage.jsx` and open `/sample`, or add an entry to `src/sandbox/registry.jsx`.

## Folder layout

```
src/
  pages/            PatientPortal (/patient), ClinicPortal (/clinic), SamplePage (/sample)
  components/
    clinic/
      dashboard/    ConsultationDashboard = Request + Queue + AboutTheForms + StudentHistory
                    (RequestCard, QueueCard, schedule forms, pagination)
      history/      ConsultationHistory
      students/     StudentDirectory, StudentDialog
      logs/         CensusLogs, VisitTable, VisitMetaDialog
      lookup/       PatientLookup, ProfileDialog
      records/      MedicalRecords, RecordDialog
      dental/       DentalExamination
      layout/       ClinicHeader, ViewNav
      auth/         LoginScreen, ChangePasswordDialog
      admin/        AdminDashboard, StaffCreateForm, StaffTable
      ClinicianWorkspace.jsx   header + tabs + active view
    patient/        HomeChoices, booking/*, status/*
    common/         Modal (<dialog> wrapper), Scopes
  services/
    clinicStore.js    shared state (browser storage or Spring/Supabase) + useClinicState() hook
    clinicService.js  actions: confirm, decline, complete, save record, submit booking, lookup...
    staffStore.js     staff accounts and login session
  constants/        shared option lists
  data/seedData.js  empty startup seeds; test rows generated on demand
  styles/           patient.css (.patient-app) and clinic.css (.clinic-app)
  sandbox/          /sandbox component gallery
```

## Spring Boot + Supabase test setup

The React clinic app reads and writes shared clinic state through a local Spring Boot API when VITE_API_BASE_URL is set. Spring stores that state as JSONB in Supabase Postgres. The Medical Records page can add 1,000 clearly marked fictional test rows while keeping non-test records.

### 1. Create or choose a Supabase project

In the Supabase dashboard, open Connect and copy a PostgreSQL connection option. For a long-running local Spring backend, use Direct if your network supports IPv6, or Session pooler if it is IPv4-only. Do not put a service-role/API key in the React app.

### 2. Start the Spring API

Open a VS Code terminal in the repository backend folder. Set the connection values from Supabase (replace the examples):

    $env:SUPABASE_JDBC_URL="jdbc:postgresql://YOUR_HOST:5432/postgres?sslmode=require"
    $env:SUPABASE_DB_USER="postgres"
    $env:SUPABASE_DB_PASSWORD="YOUR_DATABASE_PASSWORD"
    .\mvnw.cmd spring-boot:run

For the shared session pooler, copy its exact host and use the pooler username shown by Supabase (usually postgres.PROJECT_REF). The database password belongs only in the backend terminal environment. Flyway creates the clinic_state table on first start.

### 3. Start the React app

Open a second terminal in clinic-management-system (the folder containing this README), then run:

    Copy-Item .env.example .env
    npm install
    npm run dev

Open the local Vite URL, sign in to the prototype clinic portal, then open Student Medical Records and select Generate 1,000 Fictional Test Records. The synthetic rows use TEST-0001 IDs and are marked TEST DATA. Repeating the action replaces prior generated test rows and keeps other records.

### Important limits

This is a local integration and data-volume trial. The API binds to 127.0.0.1; it has no server authentication yet, and the existing staff login is still a browser-only prototype. Do not expose this API to the internet or use real patient data. Production use needs authenticated server-side roles, row-level access, audit protections, and a reviewed relational schema.
## Deploying to Vercel

`vercel.json` rewrites every path to `index.html`, so `/patient` and `/clinic` work on refresh.
Import the repo in Vercel; the defaults (build `npm run build`, output `dist`) are correct.
A Java/Spring Boot API cannot run on Vercel itself; host it separately (e.g. Render, Railway, Fly.io)
and call it from the React app.
