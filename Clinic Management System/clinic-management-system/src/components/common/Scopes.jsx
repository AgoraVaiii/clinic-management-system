/**
 * The patient and clinic stylesheets are scoped under .patient-app / .clinic-app so they
 * don't clash. Wrap a component in one of these when you render it on its own
 * (for example on /sample) so it gets the right styles.
 */
export function ClinicScope({ children, className = '' }) {
  return <div className={`clinic-app ${className}`}>{children}</div>;
}

export function PatientScope({ children, className = '' }) {
  return <div className={`patient-app ${className}`}>{children}</div>;
}
