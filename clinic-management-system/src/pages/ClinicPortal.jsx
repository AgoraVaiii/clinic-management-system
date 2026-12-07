import { useEffect, useState } from 'react';
import { useAuth, logout } from '../services/staffStore';
import { refreshClinicState } from '../services/clinicStore';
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
  const [passwordDialog, setPasswordDialog] = useState({ open: false, isDefaultPrompt: false });

  // Staff screens poll the API so new patient requests appear without a page reload.
  useEffect(() => {
    if (!session) return undefined;
    const refreshIfVisible = () => { if (!document.hidden) void refreshClinicState(); };
    const timer = setInterval(refreshIfVisible, REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [session]);

  const openPassword = (isDefaultPrompt = false) => setPasswordDialog({ open: true, isDefaultPrompt });
  const closePassword = () => setPasswordDialog((d) => ({ ...d, open: false }));
  const handleLogout = () => {
    closePassword();
    logout();
  };

  if (!session) {
    return (
      <ClinicScope className="login-locked">
        <LoginScreen onLoggedIn={({ usedDefaultPassword }) => usedDefaultPassword && openPassword(true)} />
      </ClinicScope>
    );
  }

  const workspaceProps = { onChangePassword: () => openPassword(false), onLogout: handleLogout };
  return (
    <ClinicScope>
      {session.role === 'admin'
        ? <AdminDashboard {...workspaceProps} />
        : session.role === 'doctor' || session.role === 'dentist'
          ? <ProfessionalWorkspace {...workspaceProps} role={session.role} providerName={session.name} />
          : <ClinicianWorkspace {...workspaceProps} />}
      <ChangePasswordDialog
        open={passwordDialog.open}
        isDefaultPrompt={passwordDialog.isDefaultPrompt}
        onClose={closePassword}
        onChanged={() => alert('Your password was changed.')}
      />
    </ClinicScope>
  );
}
