import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import IssueDetailModal from '../components/IssueDetailModal';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { getComplaints, getComplaintStats } from '../services/complaintService';
import { formatDateTime, formatStatusLabel, getStatusClass } from '../utils/formatters';
import '../App.css';

function TrackComplaints() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getComplaints({ status: statusFilter, search }),
      getComplaintStats(),
    ])
      .then(([issuesRes, statsRes]) => {
        if (!cancelled) {
          setComplaints(issuesRes.data || []);
          setStats(statsRes.data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'Failed to load complaints.'));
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
  }, [statusFilter, search]);

  return (
    <AppLayout
      title={isAdmin ? 'All Campus Complaints' : 'Track My Complaints'}
      subtitle={
        isAdmin
          ? 'Search and inspect all campus facility complaints across departments.'
          : 'View your submitted complaints and track live status updates.'
      }
      headerActions={
        <Link to="/report" className="primary-btn" style={{ padding: '10px 18px', fontSize: '14px' }}>
          + Submit Complaint
        </Link>
      }
    >
      {error && <div className="error-banner">{error}</div>}

      <div className="complaint-tracking-summary">
        <div className="tracking-stat">
          <h3>Total Complaints</h3>
          <h2>{stats?.totalComplaints ?? complaints.length}</h2>
        </div>

        <div className="tracking-stat">
          <h3>Pending</h3>
          <h2>{stats?.pendingComplaints ?? 0}</h2>
        </div>

        <div className="tracking-stat">
          <h3>In Progress</h3>
          <h2>{stats?.inProgressComplaints ?? 0}</h2>
        </div>

        <div className="tracking-stat">
          <h3>Resolved</h3>
          <h2>{stats?.resolvedComplaints ?? 0}</h2>
        </div>
      </div>

      <h2 className="admin-section-title">
        {isAdmin ? 'Campus Complaints' : 'My Submitted Complaints'}
      </h2>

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
      </div>

      {loading ? (
        <p>Loading complaints...</p>
      ) : complaints.length === 0 ? (
        <div className="empty-state-box">
          <p>No complaints found matching your criteria.</p>
        </div>
      ) : (
        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Issue Title</th>
                <th>Category</th>
                <th>Location</th>
                <th>Submitted Date</th>
                <th>Status</th>
                <th>Latest Remarks</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {complaints.map((complaint) => (
                <tr key={complaint.id}>
                  <td>#{complaint.id}</td>
                  <td>{complaint.title}</td>
                  <td>{complaint.categoryName || 'General'}</td>
                  <td>{complaint.location || '—'}</td>
                  <td>{formatDateTime(complaint.createdAt)}</td>
                  <td>
                    <span className={`complaint-status ${getStatusClass(complaint.status)}`}>
                      {formatStatusLabel(complaint.status)}
                    </span>
                  </td>
                  <td>{complaint.latestRemarks || 'Awaiting review'}</td>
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

      {selectedIssue && (
        <IssueDetailModal issue={selectedIssue} onClose={() => setSelectedIssue(null)} />
      )}
    </AppLayout>
  );
}

export default TrackComplaints;
