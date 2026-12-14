import { useEffect, useState } from 'react';
import { extractApiError } from '../services/api';
import { getComplaintHistory } from '../services/complaintService';
import { formatDateTime, formatStatusLabel, getStatusClass } from '../utils/formatters';

function IssueDetailModal({ issue, onClose }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!issue?.id) return;
    let cancelled = false;

    getComplaintHistory(issue.id)
      .then((res) => {
        if (!cancelled) {
          setHistory(res.data || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'Unable to load status history.'));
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
  }, [issue?.id]);

  if (!issue) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Complaint #{issue.id}</h2>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="issue-detail-grid">
          <p><strong>Title:</strong> {issue.title}</p>
          <p><strong>Category:</strong> {issue.categoryName || 'General'}</p>
          <p><strong>Location:</strong> {issue.location || '—'}</p>
          <p><strong>Priority:</strong> {formatStatusLabel(issue.priority)}</p>
          <p>
            <strong>Status:</strong>{' '}
            <span className={`complaint-status ${getStatusClass(issue.status)}`}>
              {formatStatusLabel(issue.status)}
            </span>
          </p>
          <p><strong>Reported By:</strong> {issue.reportedByName || 'Student'} {issue.reportedByEmail ? `(${issue.reportedByEmail})` : ''}</p>
          <p><strong>Assigned Staff:</strong> {issue.assignedStaffName || 'Not Assigned'}</p>
          <p><strong>Submitted:</strong> {formatDateTime(issue.createdAt)}</p>
        </div>

        <div className="issue-detail-description">
          <strong>Description</strong>
          <p>{issue.description}</p>
        </div>

        <h3 style={{ color: 'var(--heading-color)', marginTop: '20px', marginBottom: '12px' }}>
          Status Updates &amp; History
        </h3>

        {loading && <p>Loading status history...</p>}
        {error && <div className="error-banner">{error}</div>}
        {!loading && !error && history.length === 0 && (
          <p style={{ color: 'var(--text-muted)' }}>No status updates recorded yet.</p>
        )}

        {!loading && !error && history.length > 0 && (
          <div className="history-timeline">
            {history.map((item) => (
              <div key={item.id} className="history-item">
                <div className="history-item-top">
                  <span className={`complaint-status ${getStatusClass(item.newStatus)}`}>
                    {formatStatusLabel(item.newStatus)}
                  </span>
                  <span className="history-time">{formatDateTime(item.changedAt)}</span>
                </div>
                <p className="history-remarks">{item.remarks || 'Status updated'}</p>
                <small style={{ color: 'var(--text-muted)' }}>
                  Updated by {item.changedByName || 'System'}
                </small>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default IssueDetailModal;
