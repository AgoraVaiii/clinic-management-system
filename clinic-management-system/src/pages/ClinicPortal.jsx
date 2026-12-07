import { useEffect, useState } from 'react';
import { useAuth, logout, verifySession } from '../services/staffStore';
import { refreshClinicState } from '../services/clinicStore';
import { withLoading } from '../services/loadingStore';
import { ClinicScope } from '../components/common/Scopes';
import LoginScreen from '../components/clinic/auth/LoginScreen';
import ChangePasswordDialog from '../components/clinic/auth/ChangePasswordDialog';
import ClinicianWorkspace from '../components/clinic/ClinicianWorkspace';
import AdminDashboard from '../components/clinic/admin/AdminDashboard';
import ProfessionalWorkspace from '../components/clinic/ProfessionalWorkspace';

const REFRESH_INTERVAL_MS = 10000;

/** Route: /clinic — staff login, then the workspace matching the staff role. */
export default function ClinicPortal() {
  const { session } = useAuth();
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const ready = Boolean(session) && !session.mustChangePassword;

  // A session restored from sessionStorage is checked once; a 401 signs the user out.
  useEffect(() => { void verifySession(); }, []);

  // Staff screens load clinic data, then poll so new patient requests appear without a page reload.
  useEffect(() => {
    if (!ready) return undefined;
    void withLoading('Loading clinic data...', refreshClinicState);
    const refreshIfVisible = () => { if (!document.hidden) void refreshClinicState(); };
    const timer = setInterval(refreshIfVisible, REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [ready]);

  const handleLogout = () => {
    setPasswordDialogOpen(false);
    void withLoading('Signing out...', () => logout());
  };

  if (!session) {
    return (
      <ClinicScope className="login-locked">
        <LoginScreen />
      </ClinicScope>
    );
  }

  // Until the temporary password is changed, the API allows only change-password and logout.
  if (session.mustChangePassword) {
    return (
      <ClinicScope className="login-locked">
        <ChangePasswordDialog
          open
          isDefaultPrompt
          onClose={handleLogout}
          onChanged={() => alert('Your password was changed.')}
        />
      </ClinicScope>
    );
  }

  const workspaceProps = { onChangePassword: () => setPasswordDialogOpen(true), onLogout: handleLogout };
  return (
    <ClinicScope>
      {session.role === 'admin'
        ? <AdminDashboard {...workspaceProps} />
        : session.role === 'doctor' || session.role === 'dentist'
          ? <ProfessionalWorkspace {...workspaceProps} role={session.role} providerName={session.name} />
          : <ClinicianWorkspace {...workspaceProps} />}
      <ChangePasswordDialog
        open={passwordDialogOpen}
        onClose={() => setPasswordDialogOpen(false)}
        onChanged={() => alert('Your password was changed.')}
      />
    </ClinicScope>
  );
}
