import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldIcon, UserIcon, UsersIcon } from '../components/Icons';
import { useAuth } from '../context/authContextValue';
import { getDashboardPathByRole } from '../utils/formatters';
import '../App.css';

function Register() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user && user.role !== 'ADMIN') {
      navigate(getDashboardPathByRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const options = [
    {
      badge: 'Student Role',
      title: 'Student',
      description:
        'Access academic information, report campus issues, track complaints, and participate in college activities.',
      to: '/register/student',
      cta: 'Register as Student',
      primary: true,
      Icon: UserIcon,
    },
    {
      badge: 'Staff Role',
      title: 'Staff',
      description:
        'Submit your staff registration request for administrator review and manage assigned campus complaints once approved.',
      to: '/register/staff',
      cta: 'Register as Staff',
      primary: false,
      Icon: UsersIcon,
    },
    {
      badge: 'Configured Admin',
      title: 'Admin',
      description:
        'Sign in with the configured OneSpace Administrator credentials to authorize staff emails and manage campus operations.',
      to: '/login/admin',
      cta: 'Go to Admin Login',
      primary: false,
      Icon: ShieldIcon,
    },
  ];

  return (
    <div className="login-page">
      <div className="register-landing-card">
        <div style={{ marginBottom: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <Link to="/" className="back-btn" style={{ marginBottom: 0 }}>
            ← Back to Home
          </Link>
          <span className="role-chip">OneSpace • Campus life, connected.</span>
        </div>

        <h1 className="serif-heading">Join OneSpace</h1>
        <p>Choose your role to create your OneSpace account.</p>

        <div className="register-options-grid">
          {options.map((opt) => {
            const Icon = opt.Icon;
            return (
              <div className="register-option-card" key={opt.to}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="role-chip">{opt.badge}</span>
                  <span style={{ color: 'var(--heading-color)' }}><Icon /></span>
                </div>
                <h2>{opt.title}</h2>
                <p>{opt.description}</p>
                <Link
                  to={opt.to}
                  className={opt.primary ? 'primary-btn' : 'secondary-btn'}
                  style={{ textAlign: 'center', padding: '11px 16px', fontSize: '14px' }}
                >
                  {opt.cta}
                </Link>
              </div>
            );
          })}
        </div>

        <p className="login-footer" style={{ marginTop: '10px' }}>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
