import { useAuth } from '../../../services/staffStore';
import ClinicHeader from '../layout/ClinicHeader';
import StaffCreateForm from './StaffCreateForm';
import StaffTable from './StaffTable';

/**
 * Administrator workspace: staff stats, create accounts, and manage accounts.
 * Props: onChangePassword, onLogout (optional)
 */
export default function AdminDashboard({ onChangePassword, onLogout }) {
  const { accounts } = useAuth();
  const stats = [
    ['Total staff accounts', accounts.length],
    ['Clinician accounts', accounts.filter((a) => a.role === 'clinician').length],
    ['Doctor accounts', accounts.filter((a) => a.role === 'doctor').length],
    ['Dentist accounts', accounts.filter((a) => a.role === 'dentist').length],
    ['Using default password', accounts.filter((a) => a.mustChangePassword === true).length],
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
