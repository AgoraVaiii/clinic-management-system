# Architecture Index

## Implementation Guide

This index is not the full contract. Do not implement from this file alone; follow the artifact paths below.

### Global artifacts
- `unit_graph.yaml`: unit boundaries, source anchors, dependencies and shared references.
- `migration_boundary.yaml`: implementation scope; `must_rewrite` is binding, `copy_as_is` remains compatible.
- `wire_contracts.yaml`: REST request/response/error contracts; filter by `unit`.
- `shared_modules.yaml`: shared database and frontend state modules; filter by `used_by_units`.
- `cross_unit_state.yaml`: credentials and read-model state; filter by writer/reader unit.

### Unit: patient-request-api
- external trigger: booking and tracking API
- read: `units/patient-request-api/behavior.yaml`, `bindings.yaml`, `unit_decomposition.yaml`
- relevant global rows: `wire_contracts.yaml unit == patient-request-api`; shared module `clinic-database`
- completion evidence: booking and referral status contracts preserved; transaction and validation paths pass.

### Unit: clinic-workflow-api
- external trigger: clinic queue and specialist API
- read: `units/clinic-workflow-api/behavior.yaml`, `bindings.yaml`, `unit_decomposition.yaml`
- relevant global rows: `wire_contracts.yaml unit == clinic-workflow-api`; shared module `clinic-database`
- completion evidence: state transitions, routing, and audit effects verified.

### Unit: clinic-state-readmodel
- external trigger: `GET /api/demo/state`
- read: `units/clinic-state-readmodel/behavior.yaml`, `bindings.yaml`, `unit_decomposition.yaml`
- relevant global rows: cross-unit read-model flow; shared module `clinic-database`
- completion evidence: staff-only refresh and snapshot compatibility verified.

### Unit: medical-record-api
- external trigger: `GET /api/demo/medical-records`
- read: `units/medical-record-api/behavior.yaml`, `bindings.yaml`, `unit_decomposition.yaml`
- relevant global rows: shared module `clinic-database`
- completion evidence: protected endpoint and 2000-row reporting shape verified.

### Unit: staff-auth-api
- external trigger: staff login and account management
- read: `units/staff-auth-api/behavior.yaml`, `bindings.yaml`, `unit_decomposition.yaml`
- relevant global rows: `wire_contracts.yaml unit == staff-auth-api`; staff credentials state flow
- completion evidence: BCrypt login, wrong credentials, role denial, account reset/create/delete, and password change verified.

### Unit: frontend-patient-portal
- external trigger: `/patient`
- read: `units/frontend-patient-portal/behavior.yaml`, `bindings.yaml`, `unit_decomposition.yaml`
- relevant global rows: patient booking contract and `clinic-state-store`
- completion evidence: booking and tracking UI preserve existing workflow.

### Unit: frontend-clinic-portal
- external trigger: `/clinic`
- read: `units/frontend-clinic-portal/behavior.yaml`, `bindings.yaml`, `unit_decomposition.yaml`
- relevant global rows: staff auth contract, credentials flow and workflow contract
- completion evidence: login, role routing, password change, logout, and role-protected actions verified.
