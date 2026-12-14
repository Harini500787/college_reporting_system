import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import {
  BellIcon,
  MegaphoneIcon,
  SparklesIcon,
  TimetableIcon,
} from '../components/Icons';
import IssueDetailModal from '../components/IssueDetailModal';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import {
  approveStaffRequest,
  getAllUsers,
  getStaffMembers,
  getStaffRequestNotifications,
  getStaffRequests,
  getStaffRequestSummary,
  rejectStaffRequest,
  updateStaffActiveStatus,
} from '../services/authService';
import { getBookings, updateBookingStatus } from '../services/bookingService';
import {
  assignComplaint,
  getCategories,
  getComplaints,
  getComplaintStats,
  updateComplaintPriority,
  updateComplaintStatus,
} from '../services/complaintService';
import { formatDateTime, formatStatusLabel, getStatusClass } from '../utils/formatters';
import '../App.css';

function AdminDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [complaints, setComplaints] = useState([]);
  const [allComplaintsForAnalytics, setAllComplaintsForAnalytics] = useState([]);
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [staffRequests, setStaffRequests] = useState([]);
  const [staffSummary, setStaffSummary] = useState({
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    activeCount: 0,
    suspendedCount: 0,
    totalStaffCount: 0,
  });
  const [staffRequestNotifications, setStaffRequestNotifications] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [studentSearch, setStudentSearch] = useState('');
  const [staffRequestTab, setStaffRequestTab] = useState('PENDING');
  const [staffRequestSearch, setStaffRequestSearch] = useState('');
  const [staffSearch, setStaffSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [selectedStaffRequest, setSelectedStaffRequest] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentHistory, setStudentHistory] = useState([]);
  const [loadingStudentHistory, setLoadingStudentHistory] = useState(false);

  const loadComplaintsAndStats = useCallback(async () => {
    const [issuesRes, allIssuesRes, statsRes] = await Promise.all([
      getComplaints({ status: statusFilter, categoryId: categoryFilter, search }),
      getComplaints(),
      getComplaintStats(),
    ]);
    setComplaints(issuesRes.data || []);
    setAllComplaintsForAnalytics(allIssuesRes.data || []);
    setStats(statsRes.data);
  }, [statusFilter, categoryFilter, search]);

  useEffect(() => {
    if (location.hash === '#staff-management-requests') {
      const target = document.getElementById('staff-management-requests');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash, loading]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getCategories(),
      getStaffMembers(),
      getStaffRequests(),
      getStaffRequestSummary(),
      getStaffRequestNotifications(),
      getAllUsers(),
      getBookings(),
      getComplaints({ status: statusFilter, categoryId: categoryFilter, search }),
      getComplaints(),
      getComplaintStats(),
    ])
      .then(([catRes, staffRes, reqRes, summaryRes, notifRes, usersRes, bookingRes, issuesRes, allIssuesRes, statsRes]) => {
        if (!active) return;
        setCategories(catRes.data || []);
        setStaffMembers(staffRes.data || []);
        setStaffRequests(reqRes.data || []);
        setStaffSummary(summaryRes.data || {
          pendingCount: 0,
          approvedCount: 0,
          rejectedCount: 0,
          activeCount: 0,
          suspendedCount: 0,
          totalStaffCount: 0,
        });
        setStaffRequestNotifications(notifRes.data || []);
        setAllUsers(usersRes.data || []);
        setBookings(bookingRes.data || []);
        setComplaints(issuesRes.data || []);
        setAllComplaintsForAnalytics(allIssuesRes.data || []);
        setStats(statsRes.data);
        setErrorMessage('');
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(extractApiError(err, 'Failed to load admin dashboard data.'));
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
  }, [statusFilter, categoryFilter, search]);

  const handleAssignStaff = async (issueId, staffUserId) => {
    if (!staffUserId) return;
    setSuccessMessage('');
    setErrorMessage('');
    setBusyId(`assign-${issueId}`);
    try {
      await assignComplaint(issueId, Number(staffUserId));
      await loadComplaintsAndStats();
      setSuccessMessage(`Complaint #${issueId} assigned successfully.`);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to assign staff.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateComplaintPriority = async (issueId, newPriority) => {
    setSuccessMessage('');
    setErrorMessage('');
    setBusyId(`priority-${issueId}`);
    try {
      await updateComplaintPriority(issueId, newPriority);
      await loadComplaintsAndStats();
      setSuccessMessage(`Complaint #${issueId} priority updated to ${formatStatusLabel(newPriority)}.`);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to update complaint priority.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateComplaintStatus = async (issueId, newStatus) => {
    setSuccessMessage('');
    setErrorMessage('');
    setBusyId(`status-${issueId}`);
    try {
      await updateComplaintStatus(issueId, newStatus, `Status updated to ${formatStatusLabel(newStatus)} by Admin`);
      await loadComplaintsAndStats();
      setSuccessMessage(`Complaint #${issueId} status updated to ${formatStatusLabel(newStatus)}.`);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to update complaint status.'));
    } finally {
      setBusyId(null);
    }
  };

  const refreshStaffViews = useCallback(async () => {
    const [staffRes, reqRes, summaryRes, notifRes, usersRes, statsRes] = await Promise.all([
      getStaffMembers(),
      getStaffRequests(),
      getStaffRequestSummary(),
      getStaffRequestNotifications(),
      getAllUsers(),
      getComplaintStats(),
    ]);
    setStaffMembers(staffRes.data || []);
    setStaffRequests(reqRes.data || []);
    setStaffSummary(summaryRes.data || {
      pendingCount: 0,
      approvedCount: 0,
      rejectedCount: 0,
      activeCount: 0,
      suspendedCount: 0,
      totalStaffCount: 0,
    });
    setStaffRequestNotifications(notifRes.data || []);
    setAllUsers(usersRes.data || []);
    setStats(statsRes.data);
  }, []);

  const handleToggleStaffActive = async (staffMember) => {
    const nextActive = !staffMember.active;
    const actionWord = nextActive ? 'activate' : 'suspend';
    if (!window.confirm(`Are you sure you want to ${actionWord} ${staffMember.name}?`)) {
      return;
    }
    setSuccessMessage('');
    setErrorMessage('');
    setBusyId(`staff-active-${staffMember.userId}`);
    try {
      const res = await updateStaffActiveStatus(staffMember.userId, nextActive);
      await refreshStaffViews();
      setSuccessMessage(`Staff account ${res.data.name} ${nextActive ? 'activated' : 'suspended'}.`);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to update staff active status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateBookingStatus = async (bookingId, status) => {
    const actionWord = status === 'APPROVED' ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${actionWord} booking #${bookingId}?`)) {
      return;
    }

    setSuccessMessage('');
    setErrorMessage('');
    setBusyId(`booking-${bookingId}`);
    try {
      const res = await updateBookingStatus(bookingId, status);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? res.data : b))
      );
      await loadComplaintsAndStats();
      setSuccessMessage(`Booking ${status.toLowerCase()} successfully.`);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to update booking status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveStaffRequest = async (staffUser) => {
    if (!window.confirm(`Approve Staff registration request for ${staffUser.name} (${staffUser.email})?`)) {
      return;
    }
    setSuccessMessage('');
    setErrorMessage('');
    setBusyId(`staff-approve-${staffUser.userId}`);
    try {
      const res = await approveStaffRequest(staffUser.userId);
      await refreshStaffViews();
      if (selectedStaffRequest?.userId === staffUser.userId) {
        setSelectedStaffRequest(res.data);
      }
      setSuccessMessage(`Staff registration for ${res.data.name} (${res.data.staffId || res.data.email}) approved and activated.`);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to approve staff registration request.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectStaffRequest = async (staffUser) => {
    if (!window.confirm(`Reject Staff registration request for ${staffUser.name} (${staffUser.email})?`)) {
      return;
    }
    setSuccessMessage('');
    setErrorMessage('');
    setBusyId(`staff-reject-${staffUser.userId}`);
    try {
      const res = await rejectStaffRequest(staffUser.userId);
      await refreshStaffViews();
      if (selectedStaffRequest?.userId === staffUser.userId) {
        setSelectedStaffRequest(res.data);
      }
      setSuccessMessage(`Staff registration request for ${res.data.name} marked as rejected.`);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to reject staff registration request.'));
    } finally {
      setBusyId(null);
    }
  };

  const navigateToStaffReview = (tab = 'PENDING') => {
    setStaffRequestTab(tab);
    const el = document.getElementById('staff-management-requests');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleViewStudentHistory = async (student) => {
    setSelectedStudent(student);
    setStudentHistory([]);
    setLoadingStudentHistory(true);
    try {
      const res = await getComplaints({ reporterId: student.userId });
      setStudentHistory(res.data || []);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to load student complaint history.'));
    } finally {
      setLoadingStudentHistory(false);
    }
  };

  const approvedActiveStaff = useMemo(
    () => staffMembers.filter((s) => s.active && s.approvalStatus === 'APPROVED'),
    [staffMembers]
  );

  const filteredStaffRequests = useMemo(() => {
    const term = staffRequestSearch.trim().toLowerCase();
    return staffRequests
      .filter((item) => {
        if (staffRequestTab === 'PENDING') {
          return item.approvalStatus === 'PENDING';
        }
        if (staffRequestTab === 'APPROVED') {
          return item.approvalStatus === 'APPROVED';
        }
        if (staffRequestTab === 'REJECTED') {
          return item.approvalStatus === 'REJECTED';
        }
        return true;
      })
      .filter((item) => {
        if (!term) return true;
        return (
          (item.name || '').toLowerCase().includes(term) ||
          (item.email || '').toLowerCase().includes(term) ||
          (item.staffId || '').toLowerCase().includes(term) ||
          (item.department || '').toLowerCase().includes(term) ||
          (item.designation || '').toLowerCase().includes(term)
        );
      });
  }, [staffRequests, staffRequestTab, staffRequestSearch]);

  const filteredStaffWorkload = useMemo(() => {
    const workloadMap = new Map(
      (stats?.staffWorkload || []).map((w) => [w.userId, w])
    );
    const term = staffSearch.trim().toLowerCase();
    return staffMembers
      .filter((s) => {
        if (!term) return true;
        return (
          (s.name || '').toLowerCase().includes(term) ||
          (s.email || '').toLowerCase().includes(term) ||
          (s.staffId || '').toLowerCase().includes(term) ||
          (s.department || '').toLowerCase().includes(term) ||
          (s.designation || '').toLowerCase().includes(term)
        );
      })
      .map((s) => {
        const w = workloadMap.get(s.userId);
        return {
          ...s,
          assignedCount: w?.assignedCount ?? 0,
          pendingCount: w?.pendingCount ?? 0,
          inProgressCount: w?.inProgressCount ?? 0,
          resolvedCount: w?.resolvedCount ?? 0,
        };
      });
  }, [staffMembers, stats?.staffWorkload, staffSearch]);

  const students = useMemo(() => {
    const term = studentSearch.trim().toLowerCase();
    return allUsers
      .filter((u) => u.role === 'STUDENT')
      .filter((u) => {
        if (!term) return true;
        return (
          (u.name || '').toLowerCase().includes(term) ||
          (u.email || '').toLowerCase().includes(term) ||
          (u.registerNumber || '').toLowerCase().includes(term) ||
          (u.department || '').toLowerCase().includes(term)
        );
      });
  }, [allUsers, studentSearch]);

  const filteredUsers = allUsers.filter((u) => {
    const matchesRole = !userRoleFilter || u.role === userRoleFilter;
    const term = userSearch.trim().toLowerCase();
    const matchesSearch =
      !term ||
      (u.name || '').toLowerCase().includes(term) ||
      (u.email || '').toLowerCase().includes(term) ||
      (u.registerNumber || '').toLowerCase().includes(term) ||
      (u.staffId || '').toLowerCase().includes(term) ||
      (u.adminId || '').toLowerCase().includes(term) ||
      (u.department || '').toLowerCase().includes(term);
    return matchesRole && matchesSearch;
  });

  const totalIssues = stats?.totalComplaints || 0;
  const pendingBookingsCount = stats?.pendingBookings ?? bookings.filter((b) => b.status === 'PENDING').length;
  const approvedBookingsCount = stats?.approvedBookings ?? bookings.filter((b) => b.status === 'APPROVED').length;
  const totalBookingsCount = stats?.totalBookings ?? bookings.length;

  return (
    <AppLayout
      title="Admin Command Centre"
      subtitle="Oversee campus complaints, staff approvals & workload, student records, bookings, and analytics."
      showBack={false}
    >
      <div className="welcome-banner">
        <div>
          <h2>Welcome, {user?.name || 'Administrator'}!</h2>
          <p>
            {user?.adminId ? `Admin ID: ${user.adminId} • ` : ''}
            {user?.department || 'Campus Administration'} • {user?.email}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="primary-btn"
            style={{ padding: '10px 18px', fontSize: '14px' }}
            onClick={() => navigateToStaffReview('PENDING')}
          >
            Pending Staff Requests ({staffSummary.pendingCount})
          </button>
          <Link to="/notifications" className="secondary-btn">
            System Activity
          </Link>
        </div>
      </div>

      {staffSummary.pendingCount > 0 && (
        <div className="analytics-card" style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <strong>Pending Staff Registration Alert:</strong>{' '}
            {staffSummary.pendingCount} staff {staffSummary.pendingCount === 1 ? 'request is' : 'requests are'} awaiting your approval.
            {staffRequestNotifications[0]?.message ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Latest: {staffRequestNotifications[0].message}
              </div>
            ) : null}
          </div>
          <button type="button" className="action-btn-sm" onClick={() => navigateToStaffReview('PENDING')}>
            Review Pending Requests
          </button>
        </div>
      )}

      {successMessage && <div className="booking-success">{successMessage}</div>}
      {errorMessage && <div className="error-banner">{errorMessage}</div>}

      <div className="admin-stats">
        <div className="stat-card">
          <h3>Total Complaints</h3>
          <h2>{loading ? '—' : (stats?.totalComplaints ?? 0)}</h2>
        </div>
        <div className="stat-card">
          <h3>Pending Complaints</h3>
          <h2>{loading ? '—' : (stats?.pendingComplaints ?? 0)}</h2>
        </div>
        <div className="stat-card">
          <h3>In Progress</h3>
          <h2>{loading ? '—' : (stats?.inProgressComplaints ?? 0)}</h2>
        </div>
        <div className="stat-card">
          <h3>Resolved Complaints</h3>
          <h2>{loading ? '—' : (stats?.resolvedComplaints ?? 0)}</h2>
        </div>
        <div className="stat-card">
          <h3>Total Students</h3>
          <h2>{loading ? '—' : (stats?.totalStudents ?? 0)}</h2>
        </div>
        <div className="stat-card">
          <h3>Total Staff</h3>
          <h2>{loading ? '—' : (stats?.totalStaff ?? staffSummary.approvedCount)}</h2>
        </div>
        <div
          className="stat-card"
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
          onClick={() => navigateToStaffReview('PENDING')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') navigateToStaffReview('PENDING');
          }}
        >
          <h3>Pending Staff Requests</h3>
          <h2>{loading ? '—' : staffSummary.pendingCount}</h2>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
            Approved: {staffSummary.approvedCount} • Rejected: {staffSummary.rejectedCount}
          </p>
        </div>
        <div className="stat-card">
          <h3>Total Bookings</h3>
          <h2>{loading ? '—' : totalBookingsCount}</h2>
        </div>
        <div className="stat-card">
          <h3>Pending Bookings</h3>
          <h2>{loading ? '—' : pendingBookingsCount}</h2>
        </div>
        <div className="stat-card">
          <h3>Approved Events</h3>
          <h2>{loading ? '—' : approvedBookingsCount}</h2>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <div className="card-icon-badge"><TimetableIcon /></div>
          <h3>Timetable Management</h3>
          <p>Add weekly class entries and update assigned classroom rooms.</p>
          <Link to="/timetable">Manage Timetable</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><MegaphoneIcon /></div>
          <h3>Classroom Updates</h3>
          <p>Publish room change announcements and schedule notices.</p>
          <Link to="/classroom-updates">Publish Notices</Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon-badge"><SparklesIcon /></div>
          <h3>Club Event Management</h3>
          <p>Monitor, approve, or reject upcoming campus and club events.</p>
          <Link to="/club-events">Manage Events</Link>
        </div>
      </div>

      <h2 className="admin-section-title">Analytics &amp; Trends</h2>

      <div className="analytics-grid">
        <div className="analytics-card">
          <h3>Complaint Status Breakdown</h3>
          {[
            { label: 'Open', count: stats?.openComplaints ?? 0, color: 'coral' },
            { label: 'Assigned', count: stats?.assignedComplaints ?? 0, color: 'lavender' },
            { label: 'In Progress', count: stats?.inProgressComplaints ?? 0, color: '' },
            { label: 'Resolved', count: stats?.resolvedComplaints ?? 0, color: 'sage' },
            { label: 'Rejected', count: stats?.rejectedComplaints ?? 0, color: 'coral' },
          ].map((row) => {
            const pct = totalIssues > 0 ? Math.round((row.count / totalIssues) * 100) : 0;
            return (
              <div className="bar-row" key={row.label}>
                <div className="bar-row-label">
                  <span>{row.label}</span>
                  <span>{row.count} ({pct}%)</span>
                </div>
                <div className="bar-track">
                  <div className={`bar-fill ${row.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="analytics-card">
          <h3>Complaint Categories</h3>
          {!stats?.categoryStats || stats.categoryStats.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              No complaints submitted yet for category breakdown.
            </p>
          ) : (
            stats.categoryStats.map((cat) => {
              const pct = totalIssues > 0 ? Math.round((cat.count / totalIssues) * 100) : 0;
              return (
                <div className="bar-row" key={cat.categoryName}>
                  <div className="bar-row-label">
                    <span>{cat.categoryName}</span>
                    <span>{cat.count} ({pct}%)</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill lavender" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="analytics-card">
          <h3>Monthly Complaint Trends</h3>
          {!stats?.monthlyTrends || stats.monthlyTrends.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              No monthly trend data recorded yet.
            </p>
          ) : (
            stats.monthlyTrends.map((m) => {
              const pct = totalIssues > 0 ? Math.round((m.count / totalIssues) * 100) : 0;
              return (
                <div className="bar-row" key={m.month}>
                  <div className="bar-row-label">
                    <span>{m.month}</span>
                    <span>{m.count} issues</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill coral" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="analytics-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ marginBottom: 0 }}>Recent System Activity</h3>
            <Link to="/notifications" style={{ color: 'var(--coral)', fontWeight: 700, fontSize: '13px' }}>
              <BellIcon size={14} /> Feed →
            </Link>
          </div>
          {allComplaintsForAnalytics.length === 0 && bookings.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No recent complaint or booking activity yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {allComplaintsForAnalytics.slice(0, 3).map((c) => (
                <div className="history-item" key={`act-c-${c.id}`}>
                  <div className="history-item-top">
                    <strong>#{c.id}: {c.title}</strong>
                    <span className={`complaint-status ${getStatusClass(c.status)}`}>
                      {formatStatusLabel(c.status)}
                    </span>
                  </div>
                  <p className="history-remarks">
                    {c.reportedByName || 'Student'} • {formatDateTime(c.updatedAt || c.createdAt)}
                  </p>
                </div>
              ))}
              {bookings.slice(0, 2).map((b) => (
                <div className="history-item" key={`act-b-${b.id}`}>
                  <div className="history-item-top">
                    <strong>Booking: {b.eventTitle}</strong>
                    <span className="role-chip">{formatStatusLabel(b.status)}</span>
                  </div>
                  <p className="history-remarks">
                    {b.venueName || 'Equipment'} • {b.bookedByName || 'User'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <h2 className="admin-section-title">Complaint Management</h2>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search by ID, title, location, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p>Loading complaints...</p>
      ) : complaints.length === 0 ? (
        <div className="empty-state-box">
          <p>No complaints found matching the selected filters.</p>
        </div>
      ) : (
        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Issue</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Reporter</th>
                <th>Assign / Reassign Staff</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((complaint) => (
                <tr key={complaint.id}>
                  <td>#{complaint.id}</td>
                  <td>{complaint.title}</td>
                  <td>{complaint.categoryName || 'General'}</td>
                  <td>
                    <select
                      value={complaint.priority}
                      disabled={busyId === `priority-${complaint.id}`}
                      onChange={(e) => handleUpdateComplaintPriority(complaint.id, e.target.value)}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </td>
                  <td>{complaint.reportedByName || 'Student'}</td>
                  <td>
                    <select
                      value={complaint.assignedStaffId || ''}
                      disabled={busyId === `assign-${complaint.id}`}
                      onChange={(e) => handleAssignStaff(complaint.id, e.target.value)}
                    >
                      <option value="" disabled>
                        Not Assigned
                      </option>
                      {approvedActiveStaff.map((staff) => (
                        <option key={staff.userId} value={staff.userId}>
                          {staff.name} ({staff.department || 'Staff'})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      value={complaint.status}
                      disabled={busyId === `status-${complaint.id}`}
                      onChange={(e) => handleUpdateComplaintStatus(complaint.id, e.target.value)}
                    >
                      <option value="OPEN">Open</option>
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

      <div id="staff-management-requests" className="page-header-bar" style={{ marginTop: '45px', marginBottom: '18px' }}>
        <h2 className="admin-section-title" style={{ margin: 0 }}>Staff Management → Pending Registration Requests</h2>
        <Link to="/notifications" className="secondary-btn">
          View Request Notifications ({staffRequestNotifications.length})
        </Link>
      </div>

      <div className="day-selector" style={{ marginBottom: '16px' }}>
        {[
          { key: 'PENDING', label: `Pending Requests (${staffSummary.pendingCount})` },
          { key: 'APPROVED', label: `Approved Staff (${staffSummary.approvedCount})` },
          { key: 'REJECTED', label: `Rejected Requests (${staffSummary.rejectedCount})` },
          { key: 'ALL', label: `All (${staffSummary.totalStaffCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={staffRequestTab === tab.key ? 'active-day' : ''}
            onClick={() => setStaffRequestTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search staff requests by name, email, Staff ID, department, or designation..."
          value={staffRequestSearch}
          onChange={(e) => setStaffRequestSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p>Loading staff registration requests...</p>
      ) : filteredStaffRequests.length === 0 ? (
        <div className="empty-state-box" style={{ marginBottom: '28px' }}>
          <p>No staff registration records match the selected status or search.</p>
        </div>
      ) : (
        <div className="complaint-table" style={{ marginBottom: '32px' }}>
          <table>
            <thead>
              <tr>
                <th>Full Name</th>
                <th>Official Email</th>
                <th>Staff ID</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Registration Date</th>
                <th>Approval Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaffRequests.map((req) => {
                const statusBadge =
                  req.accountStatus === 'ACTIVE'
                    ? 'status-resolved'
                    : req.approvalStatus === 'PENDING'
                    ? 'status-pending'
                    : 'status-rejected';
                const statusLabel =
                  req.approvalStatus === 'PENDING'
                    ? 'Pending'
                    : req.approvalStatus === 'REJECTED'
                    ? 'Rejected'
                    : req.active
                    ? 'Active'
                    : 'Suspended';
                return (
                  <tr key={req.userId}>
                    <td>{req.name}</td>
                    <td>{req.email}</td>
                    <td><span className="role-chip">{req.staffId || '—'}</span></td>
                    <td>{req.department || '—'}</td>
                    <td>{req.designation || '—'}</td>
                    <td>{formatDateTime(req.createdAt)}</td>
                    <td>
                      <span className={`complaint-status ${statusBadge}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="action-btn-sm"
                          onClick={() => setSelectedStaffRequest(req)}
                        >
                          Inspect
                        </button>
                        {req.approvalStatus === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              className="action-btn-sm"
                              disabled={busyId === `staff-approve-${req.userId}`}
                              onClick={() => handleApproveStaffRequest(req)}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="cancel-booking-btn"
                              style={{ marginTop: 0, padding: '6px 12px', fontSize: '12px' }}
                              disabled={busyId === `staff-reject-${req.userId}`}
                              onClick={() => handleRejectStaffRequest(req)}
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <h3 style={{ color: 'var(--heading-color)', marginBottom: '12px' }}>
        Approved Staff Accounts &amp; Workload
      </h3>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search registered staff by name, Staff ID, email, department, or designation..."
          value={staffSearch}
          onChange={(e) => setStaffSearch(e.target.value)}
        />
      </div>

      <div className="booking-list" style={{ marginBottom: '34px' }}>
        {filteredStaffWorkload.filter((s) => s.approvalStatus === 'APPROVED').length === 0 ? (
          <div className="empty-state-box">
            <p>No approved staff accounts match your search.</p>
          </div>
        ) : (
          filteredStaffWorkload
            .filter((s) => s.approvalStatus === 'APPROVED')
            .map((staff) => (
              <div className="dashboard-card" key={staff.userId}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span className="role-chip">{staff.staffId || 'STAFF'}</span>
                  <span
                    className={`complaint-status ${staff.active ? 'status-resolved' : 'status-rejected'}`}
                  >
                    {staff.active ? 'Active' : 'Suspended'}
                  </span>
                </div>
                <h3>{staff.name}</h3>
                <p><strong>Email:</strong> {staff.email}</p>
                <p><strong>Department:</strong> {staff.department || 'General'}</p>
                {staff.designation && <p><strong>Designation:</strong> {staff.designation}</p>}
                <p style={{ fontSize: '13px' }}>
                  <strong>Workload:</strong> {staff.assignedCount} Assigned ({staff.pendingCount} Pending • {staff.inProgressCount} In Progress • {staff.resolvedCount} Resolved)
                </p>
                <div style={{ marginTop: 'auto', paddingTop: '10px' }}>
                  <button
                    type="button"
                    className={staff.active ? 'cancel-booking-btn' : 'action-btn-sm'}
                    style={{ marginTop: 0 }}
                    disabled={busyId === `staff-active-${staff.userId}`}
                    onClick={() => handleToggleStaffActive(staff)}
                  >
                    {staff.active ? 'Suspend Access' : 'Restore Access'}
                  </button>
                </div>
              </div>
            ))
        )}
      </div>

      <h2 className="admin-section-title">Student Management</h2>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search students by name, email, register number, or department..."
          value={studentSearch}
          onChange={(e) => setStudentSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p>Loading students...</p>
      ) : students.length === 0 ? (
        <div className="empty-state-box">
          <p>No student accounts match your search.</p>
        </div>
      ) : (
        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Student Name</th>
                <th>Email</th>
                <th>Register No.</th>
                <th>Department</th>
                <th>Year</th>
                <th>Complaint History</th>
              </tr>
            </thead>
            <tbody>
              {students.map((st) => (
                <tr key={st.userId}>
                  <td>#{st.userId}</td>
                  <td>{st.name}</td>
                  <td>{st.email}</td>
                  <td>{st.registerNumber || '—'}</td>
                  <td>{st.department || '—'}</td>
                  <td>{st.year ? `Year ${st.year}` : '—'}</td>
                  <td>
                    <button
                      type="button"
                      className="action-btn-sm"
                      onClick={() => handleViewStudentHistory(st)}
                    >
                      View Complaints
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="admin-section-title">Hall Booking Management</h2>

      {bookings.length === 0 ? (
        <div className="empty-state-box">
          <p>No hall booking requests found.</p>
        </div>
      ) : (
        <div className="booking-list">
          {bookings.map((booking) => (
            <div className="dashboard-card" key={booking.id}>
              <h3>{booking.eventTitle}</h3>
              <p><strong>Hall:</strong> {booking.venueName || 'Equipment Only'}</p>
              {booking.equipmentName && (
                <p><strong>Equipment:</strong> {booking.equipmentName} (x{booking.quantity})</p>
              )}
              <p><strong>Requested By:</strong> {booking.bookedByName || 'User'}</p>
              <p><strong>Start:</strong> {formatDateTime(booking.startTime)}</p>
              <p><strong>End:</strong> {formatDateTime(booking.endTime)}</p>
              <p>
                <strong>Status:</strong>{' '}
                <span
                  className={`complaint-status ${getStatusClass(
                    booking.status === 'APPROVED'
                      ? 'RESOLVED'
                      : booking.status === 'REJECTED' || booking.status === 'CANCELLED'
                      ? 'REJECTED'
                      : 'OPEN'
                  )}`}
                >
                  {formatStatusLabel(booking.status)}
                </span>
              </p>

              {booking.status === 'PENDING' && (
                <div>
                  <button
                    type="button"
                    disabled={busyId === `booking-${booking.id}`}
                    onClick={() => handleUpdateBookingStatus(booking.id, 'APPROVED')}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="cancel-booking-btn"
                    disabled={busyId === `booking-${booking.id}`}
                    onClick={() => handleUpdateBookingStatus(booking.id, 'REJECTED')}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <p style={{ marginTop: '25px', marginBottom: '25px' }}>
        <strong>Pending Booking Requests:</strong> {pendingBookingsCount}
      </p>

      <h2 className="admin-section-title">All User Accounts</h2>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search all users by name, email, ID, or department..."
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
        />
        <select
          value={userRoleFilter}
          onChange={(e) => setUserRoleFilter(e.target.value)}
        >
          <option value="">All Roles</option>
          <option value="STUDENT">Students</option>
          <option value="STAFF">Staff</option>
          <option value="ADMIN">Admins</option>
        </select>
      </div>

      {loading ? (
        <p>Loading users...</p>
      ) : filteredUsers.length === 0 ? (
        <div className="empty-state-box">
          <p>No users match the selected filter.</p>
        </div>
      ) : (
        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>ID / Reg No.</th>
                <th>Department</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.userId}>
                  <td>#{u.userId}</td>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className="role-chip">{u.role}</span>
                  </td>
                  <td>{u.registerNumber || u.staffId || u.adminId || '—'}</td>
                  <td>{u.department || '—'}</td>
                  <td>{!u.active ? 'Inactive' : formatStatusLabel(u.approvalStatus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedIssue && (
        <IssueDetailModal issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
      )}

      {selectedStaffRequest && (
        <div className="modal-backdrop" onClick={() => setSelectedStaffRequest(null)}>
          <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Staff Registration Request Details</h2>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedStaffRequest(null)}>
                Close
              </button>
            </div>
            <div className="profile-meta">
              <p><strong>Full Name:</strong> {selectedStaffRequest.name}</p>
              <p><strong>Official Email:</strong> {selectedStaffRequest.email}</p>
              <p><strong>Staff ID:</strong> {selectedStaffRequest.staffId || '—'}</p>
              <p><strong>Department:</strong> {selectedStaffRequest.department || '—'}</p>
              <p><strong>Designation:</strong> {selectedStaffRequest.designation || '—'}</p>
              <p><strong>Registration Date:</strong> {formatDateTime(selectedStaffRequest.createdAt)}</p>
              <p><strong>Approval Status:</strong> {formatStatusLabel(selectedStaffRequest.approvalStatus)}</p>
              <p><strong>Account Status:</strong> {formatStatusLabel(selectedStaffRequest.accountStatus)}</p>
              {selectedStaffRequest.approvedBy && (
                <p>
                  <strong>Approved By:</strong> {selectedStaffRequest.approvedBy} on {formatDateTime(selectedStaffRequest.approvedAt)}
                </p>
              )}
              {selectedStaffRequest.rejectedBy && (
                <p>
                  <strong>Rejected By:</strong> {selectedStaffRequest.rejectedBy} on {formatDateTime(selectedStaffRequest.rejectedAt)}
                </p>
              )}
            </div>
            {selectedStaffRequest.approvalStatus === 'PENDING' && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="primary-btn"
                  disabled={busyId === `staff-approve-${selectedStaffRequest.userId}`}
                  onClick={() => handleApproveStaffRequest(selectedStaffRequest)}
                >
                  Approve Staff Access
                </button>
                <button
                  type="button"
                  className="cancel-booking-btn"
                  style={{ marginTop: 0 }}
                  disabled={busyId === `staff-reject-${selectedStaffRequest.userId}`}
                  onClick={() => handleRejectStaffRequest(selectedStaffRequest)}
                >
                  Reject Request
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedStudent && (
        <div className="modal-backdrop" onClick={() => setSelectedStudent(null)}>
          <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Student Profile &amp; Complaints</h2>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedStudent(null)}>
                Close
              </button>
            </div>
            <div className="profile-meta">
              <p><strong>Name:</strong> {selectedStudent.name}</p>
              <p><strong>Email:</strong> {selectedStudent.email}</p>
              <p><strong>Register Number:</strong> {selectedStudent.registerNumber || '—'}</p>
              <p><strong>Department:</strong> {selectedStudent.department || '—'}</p>
              <p><strong>Year:</strong> {selectedStudent.year ? `Year ${selectedStudent.year}` : '—'}</p>
            </div>
            <h3 style={{ color: 'var(--heading-color)', marginBottom: '12px' }}>Submitted Complaints</h3>
            {loadingStudentHistory ? (
              <p>Loading complaint history...</p>
            ) : studentHistory.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No complaints submitted by this student.</p>
            ) : (
              <div className="history-timeline">
                {studentHistory.map((item) => (
                  <div className="history-item" key={item.id}>
                    <div className="history-item-top">
                      <strong>#{item.id}: {item.title}</strong>
                      <span className={`complaint-status ${getStatusClass(item.status)}`}>
                        {formatStatusLabel(item.status)}
                      </span>
                    </div>
                    <p className="history-remarks">{item.description}</p>
                    <small style={{ color: 'var(--text-muted)' }}>
                      {item.categoryName || 'General'} • {item.location || 'Campus'} • {formatDateTime(item.createdAt)}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  );
}

export default AdminDashboard;
