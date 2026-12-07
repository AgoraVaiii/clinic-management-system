import { useEffect, useState } from 'react';
import { refreshAccounts, useAuth } from '../../../services/staffStore';
import { withLoading } from '../../../services/loadingStore';
import ClinicHeader from '../layout/ClinicHeader';
import StaffCreateForm from './StaffCreateForm';
import StaffTable from './StaffTable';

/**
 * Administrator workspace: staff stats, create accounts, and manage accounts.
 * Props: onChangePassword, onLogout (optional)
 */
export default function AdminDashboard({ onChangePassword, onLogout }) {
  const { accounts } = useAuth();
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    void withLoading('Loading staff accounts...', refreshAccounts).then((result) => setLoadError(result.ok ? '' : result.error));
  }, []);

  const active = accounts.filter((a) => a.active);
  const stats = [
    ['Total staff accounts', active.length],
    ['Clinician accounts', active.filter((a) => a.role === 'clinician').length],
    ['Doctor accounts', active.filter((a) => a.role === 'doctor').length],
    ['Dentist accounts', active.filter((a) => a.role === 'dentist').length],
    ['Using temporary password', active.filter((a) => a.mustChangePassword).length],
  ];

  return (
    <main className="admin-workspace">
      <ClinicHeader
        title="Administration Dashboard"
        subtitle="Clinic Management System / Staff account management"
        tag="ADMINISTRATOR"
        onChangePassword={onChangePassword}
        onLogout={onLogout}
      />
      {loadError && <p className="staff-msg error" role="alert">{loadError}</p>}
      <div className="admin-grid">
        {stats.map(([label, value]) => (
          <div className="admin-stat" key={label}><small>{label}</small><strong>{value}</strong></div>
        ))}
      </div>
      <div className="admin-layout">
        <StaffCreateForm />
        <StaffTable />
      </div>
    </main>
  );
}
