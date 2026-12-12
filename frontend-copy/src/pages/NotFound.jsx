import { Link } from 'react-router-dom';
import BackButton from '../components/BackButton';
import { useAuth } from '../context/authContextValue';
import { getDashboardPathByRole } from '../utils/formatters';
import '../App.css';

function NotFound() {
  const { isAuthenticated, user } = useAuth();
  const homeOrDashboard = isAuthenticated && user ? getDashboardPathByRole(user.role) : '/';

  return (
    <div className="login-page">
      <div className="login-card" style={{ textAlign: 'center' }}>
        <h1>Page Not Found</h1>
        <p>The OneSpace page you requested does not exist or may have moved.</p>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex' }}>
            <BackButton fallbackPath={homeOrDashboard} label="Go Back" />
          </span>
          <Link
            to={homeOrDashboard}
            className="primary-btn"
            style={{ padding: '9px 18px', fontSize: '14px', lineHeight: '1.2', marginBottom: '18px' }}
          >
            {isAuthenticated ? 'Go to Dashboard' : 'Go to Home'}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFound;
