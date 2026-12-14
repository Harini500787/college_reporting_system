import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { checkStaffStatus, registerStaff } from '../services/authService';
import { formatDateTime } from '../utils/formatters';
import '../App.css';

function StaffRegister() {
  const { isAuthenticated, user } = useAuth();
  const isAdmin = isAuthenticated && user?.role === 'ADMIN';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [staffId, setStaffId] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [statusEmail, setStatusEmail] = useState('');
  const [statusResult, setStatusResult] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setMessage('');
    setError('');

    const trimmedEmail = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (name.trim().length < 2) {
      setError('Full name must contain at least 2 characters.');
      return;
    }

    if (!emailPattern.test(trimmedEmail)) {
      setError('Please enter a valid official email address.');
      return;
    }

    if (staffId.trim().length < 2) {
      setError('Staff ID must contain at least 2 characters.');
      return;
    }

    if (!department.trim() || !designation.trim()) {
      setError('Department and designation are required.');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerStaff({
        name: name.trim(),
        email: trimmedEmail,
        staffId: staffId.trim(),
        department: department.trim(),
        designation: designation.trim(),
        password,
      });

      setMessage(
        res.data?.message ||
          'Your registration request has been submitted successfully. Please wait for Admin approval before accessing the Staff Portal.'
      );
      setStatusEmail(trimmedEmail);
      setStatusResult({
        status: 'PENDING',
        message: 'Your registration is waiting for Admin approval.',
        name: res.data?.name,
        email: res.data?.email || trimmedEmail,
        staffId: res.data?.staffId,
        department: res.data?.department,
        designation: res.data?.designation,
      });

      setName('');
      setEmail('');
      setStaffId('');
      setDepartment('');
      setDesignation('');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(extractApiError(err, 'Staff registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckStatus = async (e) => {
    e.preventDefault();
    if (checkingStatus) return;

    const trimmed = statusEmail.trim();
    if (!trimmed) {
      setStatusError('Please enter your registered official email.');
      return;
    }

    setStatusError('');
    setCheckingStatus(true);
    try {
      const res = await checkStaffStatus(trimmed);
      setStatusResult(res.data);
    } catch (err) {
      setStatusError(extractApiError(err, 'Unable to check registration status.'));
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to={isAdmin ? '/admin/dashboard' : '/register'} className="back-btn" style={{ marginBottom: 0 }}>
            ← Back
          </Link>
          <span className="role-chip">Admin-Approved Staff</span>
        </div>

        <h1>Staff Registration</h1>
        <p>
          Submit your official staff details for review. An administrator will review your request and approve
          Staff Portal access.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            maxLength={100}
            required
          />

          <label>Official Email</label>
          <input
            type="email"
            placeholder="Enter your official email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Staff ID</label>
          <input
            type="text"
            placeholder="Example: STF-104"
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            minLength={2}
            maxLength={50}
            required
          />

          <label>Department</label>
          <input
            type="text"
            placeholder="Example: Electrical Maintenance"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            maxLength={100}
            required
          />

          <label>Designation</label>
          <input
            type="text"
            placeholder="Example: Maintenance Engineer"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            maxLength={100}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Create a password (min 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <label>Confirm Password</label>
          <input
            type="password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={8}
            required
          />

          {error && (
            <div className="error-banner" style={{ marginBottom: '14px' }}>
              {error}
            </div>
          )}

          {message && (
            <div className="booking-success" style={{ marginBottom: '14px' }}>
              {message}{' '}
              <Link to="/login/staff" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                Go to Staff Login
              </Link>
            </div>
          )}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Submitting Registration Request...' : 'Submit Staff Registration'}
          </button>
        </form>

        <div className="profile-meta" style={{ marginTop: '22px', marginBottom: '12px' }}>
          <h3 style={{ marginBottom: '8px', color: 'var(--heading-color)' }}>Check Registration Status</h3>
          <p style={{ marginBottom: '10px', fontSize: '13px' }}>
            Already submitted a request? Enter your official email to check whether it is Pending, Approved, or Rejected.
          </p>
          <form onSubmit={handleCheckStatus} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="email"
              placeholder="Enter submitted staff email"
              value={statusEmail}
              onChange={(e) => setStatusEmail(e.target.value)}
              style={{ flex: '1 1 200px', marginBottom: 0 }}
              required
            />
            <button type="submit" disabled={checkingStatus} style={{ width: 'auto', marginTop: 0 }}>
              {checkingStatus ? 'Checking...' : 'Check Status'}
            </button>
          </form>

          {statusError && (
            <div className="error-banner" style={{ marginTop: '10px', marginBottom: 0 }}>
              {statusError}
            </div>
          )}

          {statusResult && (
            <div
              className={statusResult.status === 'ACTIVE' ? 'booking-success' : statusResult.status === 'REJECTED' || statusResult.status === 'SUSPENDED' ? 'error-banner' : 'profile-meta'}
              style={{ marginTop: '12px', marginBottom: 0 }}
            >
              <p style={{ margin: 0 }}>
                <strong>Status: {statusResult.status}</strong> — {statusResult.message}
              </p>
              {statusResult.staffId && (
                <p style={{ margin: '6px 0 0', fontSize: '12px' }}>
                  Staff ID: {statusResult.staffId} • {statusResult.department} ({statusResult.designation})
                  {statusResult.submittedAt ? ` • Submitted: ${formatDateTime(statusResult.submittedAt)}` : ''}
                </p>
              )}
            </div>
          )}
        </div>

        <p className="login-footer">
          Already approved? <Link to="/login/staff">Staff Login</Link> •{' '}
          <Link to="/register">All Roles</Link>
        </p>
      </div>
    </div>
  );
}

export default StaffRegister;
