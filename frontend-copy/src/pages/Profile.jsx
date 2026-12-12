import { useState } from 'react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { changeMyPassword, updateMyProfile } from '../services/authService';
import { formatDateTime } from '../utils/formatters';
import '../App.css';

function Profile() {
  const { user, updateStoredUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [designation, setDesignation] = useState(user?.designation || '');
  const [year, setYear] = useState(user?.year ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!user) return null;

  const isStudent = user.role === 'STUDENT';
  const isStaffOrAdmin = user.role === 'STAFF' || user.role === 'ADMIN';

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    setError('');
    setMessage('');

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!department.trim()) {
      setError('Department is required.');
      return;
    }

    setSavingProfile(true);
    try {
      const payload = {
        name: name.trim(),
        department: department.trim(),
        year: isStudent && year !== '' ? Number(year) : null,
        designation: isStaffOrAdmin && designation.trim() ? designation.trim() : null,
      };
      const res = await updateMyProfile(payload);
      updateStoredUser(res.data);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (savingPassword) return;
    setError('');
    setMessage('');

    if (newPassword.length < 8) {
      setError('New password must contain at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await changeMyPassword({ currentPassword, newPassword });
      setMessage(res.data?.message || 'Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setError(extractApiError(err, 'Failed to change password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppLayout
      title="Profile & Settings"
      subtitle="View your institutional account details, update permitted profile fields, and manage your password."
    >
      {error && <div className="error-banner">{error}</div>}
      {message && <div className="booking-success">{message}</div>}

      <div className="profile-meta" style={{ maxWidth: '750px', margin: '0 auto 25px' }}>
        <p><strong>Official Email:</strong> {user.email}</p>
        <p><strong>Role:</strong> {user.role}</p>
        {user.registerNumber && (
          <p><strong>Register Number:</strong> {user.registerNumber}</p>
        )}
        {user.staffId && (
          <p><strong>Staff ID:</strong> {user.staffId}</p>
        )}
        {user.adminId && (
          <p><strong>Admin ID:</strong> {user.adminId}</p>
        )}
        {user.designation && (
          <p><strong>Designation:</strong> {user.designation}</p>
        )}
        <p>
          <strong>Account Status:</strong>{' '}
          {user.active === false ? 'Deactivated' : 'Active'} ({user.approvalStatus || 'APPROVED'})
        </p>
        {user.createdAt && (
          <p><strong>Member Since:</strong> {formatDateTime(user.createdAt)}</p>
        )}
      </div>

      <div className="issue-card" style={{ marginTop: 0 }}>
        <h2>Profile Information</h2>
        <p>Update your display name and department details.</p>

        <form onSubmit={handleProfileSave}>
          <label>Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            required
          />

          <label>Department</label>
          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            required
          />

          {isStaffOrAdmin && (
            <>
              <label>Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Enter designation"
              />
            </>
          )}

          {isStudent && (
            <>
              <label>Year of Study</label>
              <select value={year} onChange={(e) => setYear(e.target.value)} required>
                <option value="" disabled>Select year</option>
                {[1, 2, 3, 4, 5, 6].map((y) => (
                  <option key={y} value={y}>Year {y}</option>
                ))}
              </select>
            </>
          )}

          <button type="submit" disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>

      <div className="issue-card">
        <h2>Change Password</h2>
        <p>Keep your account secure with a strong password.</p>

        <form onSubmit={handlePasswordChange}>
          <label>Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />

          <label>New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            required
          />

          <label>Confirm New Password</label>
          <input
            type="password"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
            minLength={8}
            required
          />

          <button type="submit" disabled={savingPassword}>
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </AppLayout>
  );
}

export default Profile;
