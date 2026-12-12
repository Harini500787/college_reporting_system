import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { getDashboardPathByRole } from '../utils/formatters';
import '../App.css';

const PORTAL_META = {
  student: {
    title: 'Student Login',
    subtitle: 'Sign in with your student email to report and track campus issues.',
    emailLabel: 'Student Email',
    emailPlaceholder: 'Enter your student email',
    inputType: 'email',
    registerPath: '/register/student',
    registerLabel: 'Register as Student',
    portalKey: 'STUDENT',
  },
  staff: {
    title: 'Staff Login',
    subtitle: 'Sign in with your approved staff email to view and update assigned complaints.',
    emailLabel: 'Official Email',
    emailPlaceholder: 'Enter your registered staff email',
    inputType: 'email',
    registerPath: '/register/staff',
    registerLabel: 'Register or Check Staff Status',
    portalKey: 'STAFF',
  },
  admin: {
    title: 'Admin Login',
    subtitle: 'Sign in with your configured administrator email or Admin ID to manage OneSpace.',
    emailLabel: 'Admin Email or Identifier',
    emailPlaceholder: 'Enter Admin email or ID (e.g. ADM-001)',
    inputType: 'text',
    registerPath: null,
    registerLabel: null,
    portalKey: 'ADMIN',
  },
};

function Login({ defaultPortal }) {
  const [searchParams] = useSearchParams();
  const queryPortal = (searchParams.get('portal') || '').toLowerCase();
  const resolved = (defaultPortal || queryPortal || 'student').toLowerCase();
  const activePortal = PORTAL_META[resolved] ? resolved : 'student';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getDashboardPathByRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const trimmedIdentifier = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedIdentifier) {
      setError(
        activePortal === 'admin'
          ? 'Please enter your Admin email or identifier.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (activePortal !== 'admin' && !emailPattern.test(trimmedIdentifier)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await login(trimmedIdentifier, password, PORTAL_META[activePortal].portalKey);
      navigate(getDashboardPathByRole(profile.role), { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" className="back-btn" style={{ marginBottom: 0 }}>
            ← Back to Home
          </Link>
          <span className="role-chip">OneSpace Auth</span>
        </div>

        <div className="portal-tabs" role="tablist" aria-label="Select portal">
          {(['student', 'staff', 'admin']).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activePortal === key}
              className={`portal-tab ${activePortal === key ? 'active' : ''}`}
              onClick={() => navigate(`/login/${key}`)}
            >
              {key.charAt(0).toUpperCase() + key.slice(1)}
            </button>
          ))}
        </div>

        <h1>{PORTAL_META[activePortal].title}</h1>
        <p>{PORTAL_META[activePortal].subtitle}</p>

        <form onSubmit={handleLogin}>
          <label>{PORTAL_META[activePortal].emailLabel}</label>
          <input
            type={PORTAL_META[activePortal].inputType}
            placeholder={PORTAL_META[activePortal].emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <div className="error-banner" style={{ marginBottom: '14px' }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <p className="login-footer">
          {PORTAL_META[activePortal].registerPath ? (
            <>
              Need an account?{' '}
              <Link to={PORTAL_META[activePortal].registerPath}>
                {PORTAL_META[activePortal].registerLabel}
              </Link>
              {' '}•{' '}
              <Link to="/register">All Roles</Link>
            </>
          ) : (
            <>
              Administrator accounts are provisioned via initial system configuration.{' '}
              <Link to="/register">Student &amp; Staff Registration</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

export default Login;
