import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { registerStudent } from '../services/authService';
import { getDashboardPathByRole } from '../utils/formatters';
import '../App.css';

function StudentRegister() {
  const [name, setName] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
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

    const trimmedEmail = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (name.trim().length < 2) {
      setError('Full name must contain at least 2 characters.');
      return;
    }

    if (!emailPattern.test(trimmedEmail)) {
      setError('Please enter a valid student email address.');
      return;
    }

    if (!registerNumber.trim() || !department.trim() || !year) {
      setError('Please complete all required student details.');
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
        name: name.trim(),
        email: trimmedEmail,
        password,
        registerNumber: registerNumber.trim(),
        department: department.trim(),
        year: Number(year),
      });
      setMessage('Student account created! Redirecting to Student Login...');
      setTimeout(() => navigate('/login/student', { replace: true }), 1200);
    } catch (err) {
      setError(extractApiError(err, 'Student registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/register" className="back-btn" style={{ marginBottom: 0 }}>
            ← Back
          </Link>
          <span className="role-chip">Student Account</span>
        </div>

        <h1>Student Registration</h1>
        <p>Create your OneSpace student account to submit and track complaints.</p>

        <form onSubmit={handleRegister}>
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

          <label>Student Email</label>
          <input
            type="email"
            placeholder="Enter your student email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Student ID / Registration Number</label>
          <input
            type="text"
            placeholder="Enter your register number"
            value={registerNumber}
            onChange={(e) => setRegisterNumber(e.target.value)}
            required
          />

          <label>Department</label>
          <input
            type="text"
            placeholder="Example: CSE, ECE, IT"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            required
          />

          <label>Year of Study</label>
          <select value={year} onChange={(e) => setYear(e.target.value)} required>
            <option value="" disabled>Select your year</option>
            <option value="1">1st Year</option>
            <option value="2">2nd Year</option>
            <option value="3">3rd Year</option>
            <option value="4">4th Year</option>
            <option value="5">5th Year</option>
            <option value="6">6th Year</option>
          </select>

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
          Already have an account? <Link to="/login/student">Student Login</Link>
        </p>
      </div>
    </div>
  );
}

export default StudentRegister;
