
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { registerStudent } from '../services/authService';
import { getDashboardPathByRole } from '../utils/formatters';
import '../App.css';

function StudentRegister() {
  const [registerNumber, setRegisterNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getDashboardPathByRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (submitting) return;

    setMessage('');
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedStudentId = registerNumber.trim().toUpperCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedStudentId) {
      setError('Please enter your Student ID.');
      return;
    }

    if (!emailPattern.test(trimmedEmail)) {
      setError('Please enter a valid student email address.');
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
      await registerStudent({
        registerNumber: trimmedStudentId,
        email: trimmedEmail,
        password,
        confirmPassword,
      });

      setMessage(
        'Student account created successfully! Redirecting to Student Login...'
      );

      setTimeout(() => {
        navigate('/login/student', { replace: true });
      }, 1200);

    } catch (err) {
      setError(
        extractApiError(
          err,
          'Student registration failed. Please check your Student ID and email.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <div
          style={{
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Link to="/register" className="back-btn" style={{ marginBottom: 0 }}>
            ← Back
          </Link>

          <span className="role-chip">Student Account</span>
        </div>

        <h1>Student Registration</h1>

        <p>
          Create your OneSpace student account using your registered
          Student ID and official email.
        </p>

        <form onSubmit={handleRegister}>

          <label>Student ID / Registration Number</label>
          <input
            type="text"
            placeholder="Example: S0001"
            value={registerNumber}
            onChange={(e) => setRegisterNumber(e.target.value)}
            required
          />

          <label>Official Student Email</label>
          <input
            type="email"
            placeholder="Enter your registered student email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            placeholder="Confirm your password"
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
              {message}
            </div>
          )}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Creating Student Account...' : 'Register as Student'}
          </button>

        </form>

        <p className="login-footer">
          Already have an account?{' '}
          <Link to="/login/student">Student Login</Link>
        </p>

      </div>
    </div>
  );
}

export default StudentRegister;
