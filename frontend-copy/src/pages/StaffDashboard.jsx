import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { BellIcon, MegaphoneIcon, TimetableIcon } from '../components/Icons';
import IssueDetailModal from '../components/IssueDetailModal';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import {
  getComplaints,
  getComplaintStats,
  updateComplaintStatus,
} from '../services/complaintService';
import { getNotifications, getTimetable } from '../services/timetableService';
import { formatDateTime, formatStatusLabel } from '../utils/formatters';
import '../App.css';

function StaffDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [remarksMap, setRemarksMap] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');

  const [timetableCount, setTimetableCount] = useState(0);
  const [recentNotices, setRecentNotices] = useState([]);

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);

  const refreshComplaints = useCallback(async () => {
    const [issuesRes, statsRes] = await Promise.all([
      getComplaints({ status: statusFilter, search }),
      getComplaintStats(),
    ]);
    setComplaints(issuesRes.data || []);
    setStats(statsRes.data);
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getComplaints({ status: statusFilter, search }),
      getComplaintStats(),
      getTimetable(),
      getNotifications(),
    ])
      .then(([issuesRes, statsRes, timetableRes, notifRes]) => {
        if (!active) return;
        setComplaints(issuesRes.data || []);
        setStats(statsRes.data);
        setTimetableCount((timetableRes.data || []).length);
        setRecentNotices((notifRes.data || []).slice(0, 3));
        setErrorMessage('');
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(extractApiError(err, 'Failed to load staff dashboard data.'));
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
  }, [statusFilter, search]);

  const handleStatusUpdate = async (id, newStatus) => {
    setErrorMessage('');
    setSuccessMessage('');
    setUpdatingId(id);
    try {
      const remarks = remarksMap[id]?.trim() || '';
      await updateComplaintStatus(id, newStatus, remarks);
      await refreshComplaints();
      setRemarksMap((prev) => ({ ...prev, [id]: '' }));
      setSuccessMessage(`Complaint #${id} updated to ${formatStatusLabel(newStatus)}.`);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to update complaint status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const visibleComplaints = useMemo(() => {
    return complaints.filter(
      (c) => !priorityFilter || c.priority === priorityFilter
    );
  }, [complaints, priorityFilter]);

  const totalAssigned = stats?.totalComplaints ?? 0;
  const resolvedCount = stats?.resolvedComplaints ?? 0;
  const completionPct = totalAssigned > 0 ? Math.round((resolvedCount / totalAssigned) * 100) : 0;

  return (
    <AppLayout
      title="Staff Dashboard"
      subtitle="Manage your assigned campus maintenance complaints, track workload, and view schedules."
      showBack={false}
    >
      <div className="welcome-banner">
        <div>
          <h2>Welcome, {user?.name || 'Staff Member'}!</h2>
          <p>
            {user?.staffId ? `Staff ID: ${user.staffId} • ` : ''}
            {user?.department || 'Campus Facilities'}
            {user?.designation ? ` • ${user.designation}` : ''}
            {user?.email ? ` • ${user.email}` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/notifications" className="primary-btn" style={{ padding: '10px 18px', fontSize: '14px' }}>
            View Notifications
          </Link>
          <Link to="/profile" className="secondary-btn">
            My Profile
          </Link>
        </div>
      </div>

      {successMessage && <div className="booking-success">{successMessage}</div>}
      {errorMessage && <div className="error-banner">{errorMessage}</div>}

      <div className="complaint-tracking-summary">
        <div className="tracking-stat">
          <h3>Assigned Complaints</h3>
          <h2>{loading ? '—' : totalAssigned}</h2>
        </div>

        <div className="tracking-stat">
          <h3>Pending Tasks</h3>
          <h2>{loading ? '—' : (stats?.pendingComplaints ?? 0)}</h2>
        </div>

        <div className="tracking-stat">
          <h3>In Progress</h3>
          <h2>{loading ? '—' : (stats?.inProgressComplaints ?? 0)}</h2>
        </div>

        <div className="tracking-stat">
          <h3>Resolved</h3>
          <h2>{loading ? '—' : resolvedCount}</h2>
        </div>
      </div>

      <div className="analytics-card" style={{ marginBottom: '28px' }}>
        <h3>Workload Overview</h3>
        <div className="bar-row">
          <div className="bar-row-label">
            <span>Resolution Progress</span>
            <span>{resolvedCount} / {totalAssigned} resolved ({completionPct}%)</span>
          </div>
          <div className="bar-track">
            <div className="bar-fill sage" style={{ width: `${completionPct}%` }} />
          </div>
        </div>
      </div>

      <h2 className="admin-section-title">My Assigned Complaints</h2>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search assigned complaints by ID, title, or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="">All Priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="URGENT">Urgent</option>
        </select>
      </div>

      {loading ? (
        <p>Loading assigned complaints...</p>
      ) : visibleComplaints.length === 0 ? (
        <div className="empty-state-box">
          <p>No assigned complaints match your current filter.</p>
        </div>
      ) : (
        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Complaint</th>
                <th>Category</th>
                <th>Location</th>
                <th>Priority</th>
                <th>Progress Remarks</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {visibleComplaints.map((complaint) => (
                <tr key={complaint.id}>
                  <td>#{complaint.id}</td>
                  <td>{complaint.title}</td>
                  <td>{complaint.categoryName || 'General'}</td>
                  <td>{complaint.location || '—'}</td>
                  <td>{formatStatusLabel(complaint.priority)}</td>
                  <td>
                    <input
                      type="text"
                      placeholder="Add progress note..."
                      value={remarksMap[complaint.id] || ''}
                      onChange={(e) =>
                        setRemarksMap((prev) => ({ ...prev, [complaint.id]: e.target.value }))
                      }
                      style={{ padding: '7px 10px', fontSize: '13px', minWidth: '160px' }}
                    />
                  </td>
                  <td>
                    <select
                      value={complaint.status}
                      disabled={updatingId === complaint.id}
                      onChange={(e) => handleStatusUpdate(complaint.id, e.target.value)}
                    >
                      <option value="ASSIGNED">Assigned</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="action-btn-sm"
                      onClick={() => setSelectedIssue(complaint)}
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

      <h2 className="admin-section-title">Campus Quick Access</h2>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <div className="card-icon-badge"><TimetableIcon /></div>
          <h3>Class Timetable</h3>
          <p>{timetableCount} scheduled class slots available across Monday–Friday.</p>
          <Link to="/timetable">Open Timetable</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><MegaphoneIcon /></div>
          <h3>Classroom Updates</h3>
          <p>
            {recentNotices.length > 0
              ? `Latest notice: ${recentNotices[0].message}`
              : 'No classroom change announcements yet.'}
          </p>
          <Link to="/classroom-updates">View All Updates</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><BellIcon /></div>
          <h3>Notifications</h3>
          <p>View newly assigned complaints, classroom notices, and booking updates.</p>
          <Link to="/notifications">Open Notifications</Link>
        </div>
      </div>

      {recentNotices.length > 0 && (
        <>
          <h2 className="admin-section-title">Latest Classroom Notices</h2>
          <div className="booking-list">
            {recentNotices.map((n) => (
              <div className="dashboard-card" key={n.id}>
                <h3>Room Change ({n.targetSection})</h3>
                <p>{n.message}</p>
                <p><strong>Updated:</strong> {formatDateTime(n.createdAt)}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {selectedIssue && (
        <IssueDetailModal issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
      )}
    </AppLayout>
  );
}

export default StaffDashboard;
