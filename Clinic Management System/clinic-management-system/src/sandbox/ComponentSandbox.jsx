import { Link, NavLink, useParams } from 'react-router-dom';
import { resetDemoData } from '../services/clinicStore';
import { ClinicScope, PatientScope } from '../components/common/Scopes';
import { SANDBOX_COMPONENTS } from './registry';
import './sandbox.css';

/** Routes: /sandbox and /sandbox/:name — preview any single component (testing only). */
export default function ComponentSandbox() {
  const { name } = useParams();
  const entry = SANDBOX_COMPONENTS.find((c) => c.name.toLowerCase() === (name || '').toLowerCase());
  const Scope = entry?.side === 'patient' ? PatientScope : ClinicScope;

  function handleReset() {
    if (confirm('Restore the original sample data? All requests, records and bookings you added will be removed.')) resetDemoData();
  }

  return (
    <div className="sandbox">
      <aside className="sandbox-sidebar">
        <h1>Component sandbox</h1>
        <p>Testing only. Data is shared with <Link to="/patient">/patient</Link> and <Link to="/clinic">/clinic</Link>.</p>
        {['clinic', 'patient'].map((side) => (
          <div key={side}>
            <h2>{side === 'clinic' ? 'Clinic' : 'Patient'}</h2>
            <ul>
              {SANDBOX_COMPONENTS.filter((c) => c.side === side).map((c) => (
                <li key={c.name}><NavLink to={`/sandbox/${c.name}`}>{c.name}</NavLink></li>
              ))}
            </ul>
          </div>
        ))}
        <button type="button" className="sandbox-reset" onClick={handleReset}>Reset demo data</button>
      </aside>
      <main className="sandbox-stage">
        {entry ? (
          <>
            <div className="sandbox-title">
              <code>&lt;{entry.name} /&gt;</code>
              {entry.note && <span>{entry.note}</span>}
            </div>
            <Scope className="sandbox-scope">{entry.render()}</Scope>
          </>
        ) : (
          <div className="sandbox-intro">
            <h2>{name ? `No component named "${name}"` : 'Pick a component'}</h2>
            <p>Choose a component on the left, or go to <code>/sandbox/Queue</code>, <code>/sandbox/QueueCard</code>, <code>/sandbox/ConsultationDashboard</code> and so on.</p>
            <p>To try a component on a blank page, edit <code>src/pages/SamplePage.jsx</code> and open <Link to="/sample">/sample</Link>.</p>
          </div>
        )}
      </main>
    </div>
  );
}
