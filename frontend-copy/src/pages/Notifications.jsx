import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { getStaffRequestNotifications } from '../services/authService';
import { getBookings, getMyBookings } from '../services/bookingService';
import { getComplaints } from '../services/complaintService';
import { getNotifications } from '../services/timetableService';
import { formatDateTime, formatStatusLabel, getDashboardPathByRole } from '../utils/formatters';
import '../App.css';

function Notifications() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isStaff = user?.role === 'STAFF';

  const [classroomNotices, setClassroomNotices] = useState([]);
  const [staffRequestNotices, setStaffRequestNotices] = useState([]);
  const [issues, setIssues] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const bookingReq = isAdmin ? getBookings() : getMyBookings();
    const staffReq = isAdmin ? getStaffRequestNotifications() : Promise.resolve({ data: [] });

    Promise.all([getNotifications(), getComplaints(), bookingReq, staffReq])
      .then(([notifRes, issueRes, bookingRes, staffNotifRes]) => {
        if (!active) return;
        setClassroomNotices(
          (notifRes.data || []).filter((n) => n.targetSection !== 'ADMIN_STAFF_REQUESTS')
        );
        setStaffRequestNotices(staffNotifRes.data || []);
        setIssues(issueRes.data || []);
        setBookings(bookingRes.data || []);
        setError('');
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Unable to load notifications.'));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const feedItems = useMemo(() => {
    const items = [];

    if (isAdmin) {
      staffRequestNotices.forEach((n) => {
        items.push({
          id: `staff-req-${n.id}`,
          category: 'STAFF_REQUEST',
          badge: 'Staff Request',
          title: 'Pending Staff Registration',
          message: n.message,
          timestamp: n.createdAt,
          linkTo: '/admin/dashboard#staff-management-requests',
          linkLabel: 'Review Pending Requests',
        });
      });
    }

    classroomNotices.forEach((n) => {
      items.push({
        id: `notice-${n.id}`,
        category: 'CLASSROOM',
        badge: `Classroom (${n.targetSection || 'ALL'})`,
        title: 'Classroom Update',
        message: n.message,
        timestamp: n.createdAt,
        linkTo: '/classroom-updates',
        linkLabel: 'View Classroom Updates',
      });
    });

    issues.forEach((issue) => {
      items.push({
        id: `issue-${issue.id}`,
        category: 'COMPLAINT',
        badge: `Complaint #${issue.id} • ${formatStatusLabel(issue.status)}`,
        title: issue.title,
        message:
          issue.latestRemarks ||
          (issue.assignedStaffName
            ? `Assigned to ${issue.assignedStaffName}`
            : `Location: ${issue.location || 'Campus'}`),
        timestamp: issue.updatedAt || issue.createdAt,
        linkTo: isStaff ? '/staff/dashboard' : isAdmin ? '/admin/dashboard' : '/track-complaints',
        linkLabel: isStaff ? 'Open Staff Portal' : isAdmin ? 'Manage Complaints' : 'Track Complaint',
      });
    });

    bookings.forEach((b) => {
      items.push({
        id: `booking-${b.id}`,
        category: 'BOOKING',
        badge: `Booking • ${formatStatusLabel(b.status)}`,
        title: b.eventTitle,
        message: `${b.venueName || 'Campus Equipment'} (${formatDateTime(b.startTime)})`,
        timestamp: b.createdAt,
        linkTo: isAdmin ? '/admin/dashboard' : '/hall-booking',
        linkLabel: isAdmin ? 'Review Bookings' : 'View Hall Booking',
      });
    });

    return items.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  }, [classroomNotices, staffRequestNotices, issues, bookings, isAdmin, isStaff]);

  const filteredFeed = feedItems.filter(
    (item) => typeFilter === 'ALL' || item.category === typeFilter
  );

  return (
    <AppLayout
      title="Notifications & Activity Feed"
      subtitle="Live updates from complaint progress, hall booking statuses, and classroom announcements."
      headerActions={
        <Link to={getDashboardPathByRole(user?.role)} className="secondary-btn">
          Return to Dashboard
        </Link>
      }
    >
      {error && <div className="error-banner">{error}</div>}

      <div className="complaint-tracking-summary">
        <div className="tracking-stat">
          <h3>Total Updates</h3>
          <h2>{loading ? '—' : feedItems.length}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Classroom Notices</h3>
          <h2>{loading ? '—' : classroomNotices.length}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Complaint Updates</h3>
          <h2>{loading ? '—' : issues.length}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Booking Updates</h3>
          <h2>{loading ? '—' : bookings.length}</h2>
        </div>
      </div>

      <div className="day-selector" style={{ marginTop: '12px' }}>
        {[
          { key: 'ALL', label: `All (${feedItems.length})` },
          ...(isAdmin ? [{ key: 'STAFF_REQUEST', label: `Staff Requests (${staffRequestNotices.length})` }] : []),
          { key: 'CLASSROOM', label: `Classroom (${classroomNotices.length})` },
          { key: 'COMPLAINT', label: `Complaints (${issues.length})` },
          { key: 'BOOKING', label: `Bookings (${bookings.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={typeFilter === tab.key ? 'active-day' : ''}
            onClick={() => setTypeFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading notifications...</p>
      ) : filteredFeed.length === 0 ? (
        <div className="empty-state-box">
          <p>No notifications found in this category.</p>
        </div>
      ) : (
        <div className="booking-list">
          {filteredFeed.map((item) => (
            <div className="dashboard-card" key={item.id}>
              <span className="role-chip" style={{ marginBottom: '8px' }}>
                {item.badge}
              </span>
              <h3>{item.title}</h3>
              <p>{item.message}</p>
              <p style={{ fontSize: '12px', marginTop: 'auto' }}>
                <strong>Updated:</strong> {formatDateTime(item.timestamp)}
              </p>
              <Link to={item.linkTo} style={{ marginTop: '10px', width: 'fit-content' }}>
                {item.linkLabel}
              </Link>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

export default Notifications;
