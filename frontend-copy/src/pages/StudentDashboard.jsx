import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import {
  BuildingIcon,
  MegaphoneIcon,
  ReportIcon,
  SparklesIcon,
  TimetableIcon,
  TrackIcon,
} from '../components/Icons';
import IssueDetailModal from '../components/IssueDetailModal';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { getBookings } from '../services/bookingService';
import { getComplaints, getComplaintStats } from '../services/complaintService';
import { getNotifications } from '../services/timetableService';
import { formatDateTime, formatStatusLabel, getStatusClass } from '../utils/formatters';
import '../App.css';

function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getComplaintStats(),
      getComplaints(),
      getNotifications(),
      getBookings(),
    ])
      .then(([statsRes, issuesRes, notifRes, bookingRes]) => {
        if (!cancelled) {
          setStats(statsRes.data);
          setRecentComplaints((issuesRes.data || []).slice(0, 5));
          setRecentNotifications((notifRes.data || []).slice(0, 3));
          const approved = (bookingRes.data || []).filter((b) => b.status === 'APPROVED');
          setUpcomingEvents(approved.slice(0, 3));
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'Unable to load dashboard data.'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AppLayout
      title="Student Dashboard"
      subtitle="Campus life, connected — manage complaints, schedules, hall bookings, and club events."
      showBack={false}
    >
      <div className="welcome-banner">
        <div>
          <h2>Welcome back, {user?.name || 'Student'}!</h2>
          <p>
            {user?.registerNumber ? `${user.registerNumber} • ` : ''}
            {user?.department || 'Student'}
            {user?.year ? ` • Year ${user.year}` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/report" className="primary-btn" style={{ padding: '10px 18px', fontSize: '14px' }}>
            + Report Complaint
          </Link>
          <Link to="/profile" className="secondary-btn">
            My Profile
          </Link>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="complaint-tracking-summary">
        <div className="tracking-stat">
          <h3>Total Submitted</h3>
          <h2>{loading ? '—' : (stats?.totalComplaints ?? 0)}</h2>
        </div>

        <div className="tracking-stat">
          <h3>Pending</h3>
          <h2>{loading ? '—' : (stats?.pendingComplaints ?? 0)}</h2>
        </div>

        <div className="tracking-stat">
          <h3>In Progress</h3>
          <h2>{loading ? '—' : (stats?.inProgressComplaints ?? 0)}</h2>
        </div>

        <div className="tracking-stat">
          <h3>Resolved</h3>
          <h2>{loading ? '—' : (stats?.resolvedComplaints ?? 0)}</h2>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <div className="card-icon-badge"><ReportIcon /></div>
          <h3>Report a Complaint</h3>
          <p>Submit campus facility problems with category, location, and priority.</p>
          <Link to="/report">Open</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><TrackIcon /></div>
          <h3>My Complaints</h3>
          <p>Check live status updates, progress timelines, and staff remarks.</p>
          <Link to="/track-complaints">View</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><TimetableIcon /></div>
          <h3>My Timetable</h3>
          <p>View your weekly academic class schedule, subjects, and classrooms.</p>
          <Link to="/timetable">View Timetable</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><MegaphoneIcon /></div>
          <h3>Classroom Updates</h3>
          <p>Check room change announcements, notices, and schedule alerts.</p>
          <Link to="/classroom-updates">View Updates</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><BuildingIcon /></div>
          <h3>Hall Booking</h3>
          <p>Check available halls, submit requests, and view booking history.</p>
          <Link to="/hall-booking">Book Hall</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><SparklesIcon /></div>
          <h3>Club Events</h3>
          <p>Explore upcoming approved campus events, venues, and schedules.</p>
          <Link to="/club-events">Explore Events</Link>
        </div>
      </div>

      <div className="analytics-grid">
        <div className="analytics-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ marginBottom: 0 }}>Recent Notifications</h3>
            <Link to="/notifications" style={{ color: 'var(--coral)', fontWeight: 700, fontSize: '13px' }}>
              View All →
            </Link>
          </div>
          {loading ? (
            <p>Loading notifications...</p>
          ) : recentNotifications.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              No classroom notices at this time.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {recentNotifications.map((n) => (
                <div className="history-item" key={n.id}>
                  <div className="history-item-top">
                    <span className="role-chip">{n.targetSection}</span>
                    <span className="history-time">{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="history-remarks">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="analytics-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ marginBottom: 0 }}>Upcoming Events</h3>
            <Link to="/club-events" style={{ color: 'var(--coral)', fontWeight: 700, fontSize: '13px' }}>
              View All →
            </Link>
          </div>
          {loading ? (
            <p>Loading upcoming events...</p>
          ) : upcomingEvents.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              No approved upcoming events scheduled yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {upcomingEvents.map((ev) => (
                <div className="history-item" key={ev.id}>
                  <div className="history-item-top">
                    <strong>{ev.eventTitle}</strong>
                    <span className="role-chip">{ev.venueName || 'Campus'}</span>
                  </div>
                  <p className="history-remarks">{formatDateTime(ev.startTime)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <h2 className="admin-section-title">Recent Complaints</h2>

      {loading ? (
        <p>Loading recent complaints...</p>
      ) : recentComplaints.length === 0 ? (
        <div className="empty-state-box">
          <p>You have not submitted any complaints yet.</p>
        </div>
      ) : (
        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {recentComplaints.map((issue) => (
                <tr key={issue.id}>
                  <td>#{issue.id}</td>
                  <td>{issue.title}</td>
                  <td>{issue.categoryName || 'General'}</td>
                  <td>{formatDateTime(issue.createdAt)}</td>
                  <td>
                    <span className={`complaint-status ${getStatusClass(issue.status)}`}>
                      {formatStatusLabel(issue.status)}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="action-btn-sm"
                      onClick={() => setSelectedIssue(issue)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedIssue && (
        <IssueDetailModal issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
      )}
    </AppLayout>
  );
}

export default StudentDashboard;
