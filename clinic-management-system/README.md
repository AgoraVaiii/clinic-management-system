# Clinic Management System (React prototype)

React + Vite conversion of `PATIENT SIDE.html` and `CLINICIAN AND ADMIN PORTAL.html`.

> **Prototype only.** Data is saved in the browser's `localStorage`. This is not secure
> medical-record storage. Use fictional data only.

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
Demo referral codes: `DEMO-PENDING-2026`, `DEMO-ACCEPTED-2026`.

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
    clinicStore.js    the data (localStorage) + useClinicState() hook
    clinicService.js  actions: confirm, decline, complete, save record, submit booking, lookup...
    staffStore.js     staff accounts and login session
  constants/        shared option lists
  data/seedData.js  fictional sample data
  styles/           patient.css (.patient-app) and clinic.css (.clinic-app)
  sandbox/          /sandbox component gallery
```

## Connecting a real backend later

Components never touch `localStorage` directly. They only call:

- `useClinicState()` to read data, and
- the async functions in `services/clinicService.js` / `services/staffStore.js` to change it.

To move to a server (e.g. Spring Boot + PostgreSQL), replace the bodies of those functions with
`fetch()` calls to your API and load data from the API instead of `localStorage`. Each action
already returns a Promise of `{ ok, error }`, so the components should need few or no changes.
Login must move to the server too (hashed passwords, sessions/JWT, role checks on every endpoint).

## Deploying to Vercel

`vercel.json` rewrites every path to `index.html`, so `/patient` and `/clinic` work on refresh.
Import the repo in Vercel; the defaults (build `npm run build`, output `dist`) are correct.
A Java/Spring Boot API cannot run on Vercel itself; host it separately (e.g. Render, Railway, Fly.io)
and call it from the React app.
