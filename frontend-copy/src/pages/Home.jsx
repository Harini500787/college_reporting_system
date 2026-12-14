import { Link } from 'react-router-dom';
import {
  BellIcon,
  BuildingIcon,
  ReportIcon,
  ShieldIcon,
  TimetableIcon,
  TrackIcon,
  UserIcon,
  UsersIcon,
} from '../components/Icons';
import { useAuth } from '../context/authContextValue';
import { useTheme } from '../context/useTheme';
import { getDashboardPathByRole } from '../utils/formatters';
import '../App.css';

function Home() {
  const { isAuthenticated, user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const dashboardPath = user ? getDashboardPathByRole(user.role) : '/register';

  const getPortalTarget = (targetRole, directPath, loginPath) => {
    if (!isAuthenticated || !user) {
      return loginPath;
    }
    if (user.role === targetRole) {
      return directPath;
    }
    return null;
  };

  const portals = [
    {
      role: 'STUDENT',
      title: 'Student Portal',
      description: 'Report campus facility issues, track complaint status, check timetables, and request halls.',
      directPath: '/student-dashboard',
      loginPath: '/login/student',
      cta: 'Open Student Portal',
      Icon: UserIcon,
    },
    {
      role: 'STAFF',
      title: 'Staff Portal',
      description: 'View assigned maintenance complaints, update resolution progress, and check schedules.',
      directPath: '/staff/dashboard',
      loginPath: '/login/staff',
      cta: 'Open Staff Portal',
      Icon: UsersIcon,
    },
    {
      role: 'ADMIN',
      title: 'Admin Portal',
      description: 'Oversee campus complaints, assign staff, approve hall bookings, and publish class notices.',
      directPath: '/admin/dashboard',
      loginPath: '/login/admin',
      cta: 'Open Admin Portal',
      Icon: ShieldIcon,
    },
  ];

  return (
    <div className="home">
      <nav className="navbar">
        <Link to="/" className="logo">OneSpace</Link>

        <div className="nav-links">
          <Link to="/">Home</Link>
          <a href="#portals">Portals</a>
          {isAuthenticated && user ? (
            <>
              <Link to={dashboardPath}>My Dashboard</Link>
              <Link to="/notifications">Notifications</Link>
              <Link to="/profile">Profile</Link>
              <button
                type="button"
                className="theme-toggle-btn"
                aria-label="Toggle dark and light theme"
                onClick={toggleTheme}
              >
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
              <button type="button" className="nav-logout-btn" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register" className="register-btn">Register</Link>
              <button
                type="button"
                className="theme-toggle-btn"
                aria-label="Toggle dark and light theme"
                onClick={toggleTheme}
              >
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </>
          )}
        </div>
      </nav>

      <section className="hero">
        <span className="hero-tagline">Campus life, connected.</span>
        <h1>Your Campus, One Space</h1>
        <p>
          A smarter way to report college facility issues, track complaints,
          manage club events, book halls, and stay updated with classroom notices.
        </p>
        <Link to={isAuthenticated && user ? dashboardPath : '/register'} className="primary-btn">
          {isAuthenticated && user ? 'Go to My Portal' : 'Join OneSpace'}
        </Link>
      </section>

      <section className="features">
        <h2>What You Can Do</h2>

        <div className="feature-container">
          <div className="feature-card">
            <div className="card-icon-badge"><ReportIcon /></div>
            <h3>Issue Reporting</h3>
            <p>Submit college facility complaints with category, location, and priority.</p>
          </div>

          <div className="feature-card">
            <div className="card-icon-badge"><TrackIcon /></div>
            <h3>Complaint Tracking</h3>
            <p>Stay updated on staff assignments and live status timelines.</p>
          </div>

          <div className="feature-card">
            <div className="card-icon-badge"><BuildingIcon /></div>
            <h3>Hall Booking &amp; Events</h3>
            <p>Reserve campus venues and browse upcoming approved club activities.</p>
          </div>

          <div className="feature-card">
            <div className="card-icon-badge"><TimetableIcon /></div>
            <h3>Timetable &amp; Notices</h3>
            <p>Check academic schedules alongside dedicated classroom announcements.</p>
          </div>
        </div>
      </section>

      <section id="portals" className="portals-section">
        <h2>Campus Portals</h2>
        <p>Access the dedicated portal for your campus role.</p>

        <div className="dashboard-grid">
          {portals.map((portal) => {
            const target = getPortalTarget(portal.role, portal.directPath, portal.loginPath);
            const Icon = portal.Icon;
            return (
              <div className="dashboard-card" key={portal.role}>
                <div className="card-icon-badge"><Icon /></div>
                <h3>{portal.title}</h3>
                <p>{portal.description}</p>
                {target ? (
                  <Link to={target}>{portal.cta}</Link>
                ) : (
                  <span style={{ marginTop: 'auto', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>
                    Signed in as {user?.role} — logout to switch portals
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="portal-footer">
        OneSpace — Campus life, connected. <BellIcon size={14} />
      </footer>
    </div>
  );
}

export default Home;
