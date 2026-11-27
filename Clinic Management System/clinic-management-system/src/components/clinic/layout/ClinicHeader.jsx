/**
 * Page header used by the clinician and admin workspaces.
 * Props: title, subtitle, tag, onChangePassword, onLogout (buttons hidden if not given)
 */
export default function ClinicHeader({ title, subtitle, tag, onChangePassword, onLogout }) {
  return (
    <header className="clinic-header no-print">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="header-actions">
        {tag && <div className="header-tag">{tag}</div>}
        {onChangePassword && <button type="button" className="neutral" onClick={onChangePassword}>Change Password</button>}
        {onLogout && <button type="button" className="logout-btn" onClick={onLogout}>Log Out</button>}
      </div>
    </header>
  );
}
