import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import { useTheme } from '../context/useTheme';
import { getDashboardPathByRole } from '../utils/formatters';
import { getPortalLabel, getPortalNavItems, getPortalThemeClass } from '../utils/navigation';
import BackButton from './BackButton';
import {
  BellIcon,
  BuildingIcon,
  DashboardIcon,
  MegaphoneIcon,
  ReportIcon,
  SparklesIcon,
  TimetableIcon,
  TrackIcon,
  UserIcon,
} from './Icons';

const NAV_ICON_MAP = {
  dashboard: DashboardIcon,
  report: ReportIcon,
  track: TrackIcon,
  timetable: TimetableIcon,
  updates: MegaphoneIcon,
  booking: BuildingIcon,
  events: SparklesIcon,
  notifications: BellIcon,
  profile: UserIcon,
};

function AppLayout({
  title,
  subtitle,
  showBack = true,
  backFallback,
  headerActions,
  children,
}) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = getPortalNavItems(user?.role);
  const portalLabel = getPortalLabel(user?.role);
  const portalTheme = getPortalThemeClass(user?.role);
  const dashboardPath = getDashboardPathByRole(user?.role);

  return (
    <div className={`dashboard ${portalTheme}`}>
      <nav className="navbar portal-navbar">
        <div className="navbar-left">
          <button
            type="button"
            className="sidebar-toggle-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            ☰
          </button>
          <Link to={dashboardPath} className="logo">
            OneSpace
          </Link>
          <span className="nav-role-pill">{portalLabel}</span>
        </div>

        <div className="nav-links">
          <Link to="/" className="nav-desktop-only">Home</Link>
          <Link to={dashboardPath} className="nav-desktop-only">Dashboard</Link>
          <Link to="/notifications" className="nav-desktop-only">Notifications</Link>
          <Link to="/profile" className="nav-desktop-only">Profile</Link>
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
        </div>
      </nav>

      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <div className="portal-shell">
        <aside className={`portal-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            ✕ Close
          </button>
          <div className="sidebar-role-badge">
            {user?.name || portalLabel}
          </div>

          {navItems.map((item) => {
            const Icon = NAV_ICON_MAP[item.icon] || DashboardIcon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </aside>

        <main className="portal-main">
          <div className="dashboard-content">
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span>/</span>
              {showBack ? (
                <>
                  <Link to={dashboardPath}>{portalLabel}</Link>
                  {title && (
                    <>
                      <span>/</span>
                      <span>{title}</span>
                    </>
                  )}
                </>
              ) : (
                <span>{portalLabel}</span>
              )}
            </nav>

            {showBack && <BackButton fallbackPath={backFallback || dashboardPath} />}

            {(title || subtitle || headerActions) && (
              <div className="page-header-bar">
                <div>
                  {title && <h1>{title}</h1>}
                  {subtitle && <p>{subtitle}</p>}
                </div>
                {headerActions && <div className="page-header-actions">{headerActions}</div>}
              </div>
            )}

            {children}
          </div>

          <footer className="portal-footer">
            OneSpace — Campus life, connected.
          </footer>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
