import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { createNotification, getNotifications } from '../services/timetableService';
import { formatDateTime } from '../utils/formatters';
import '../App.css';

function ClassroomUpdates() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [notifications, setNotifications] = useState([]);
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getNotifications()
      .then((res) => {
        if (!cancelled) {
          setNotifications(
            (res.data || []).filter((n) => n.targetSection !== 'ADMIN_STAFF_REQUESTS')
          );
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'Unable to load classroom updates.'));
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

  const sections = useMemo(() => {
    const set = new Set(notifications.map((n) => n.targetSection).filter(Boolean));
    return Array.from(set).sort();
  }, [notifications]);

  const filteredNotifications = notifications.filter((n) => {
    const matchesSection = !sectionFilter || n.targetSection === sectionFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      (n.message || '').toLowerCase().includes(term) ||
      (n.targetSection || '').toLowerCase().includes(term);
    return matchesSection && matchesSearch;
  });

  const handlePublish = async (e) => {
    e.preventDefault();
    if (publishing) return;

    setError('');
    setSuccess('');

    const form = e.currentTarget;
    const formData = new FormData(form);

    const subject = String(formData.get('subject') || '').trim();
    const day = String(formData.get('day') || '').trim();
    const oldRoom = String(formData.get('oldRoom') || '').trim();
    const newRoom = String(formData.get('newRoom') || '').trim();
    const time = String(formData.get('time') || '').trim();
    const targetSection = String(formData.get('targetSection') || 'ALL').trim() || 'ALL';

    if (subject.length < 2) {
      setError('Subject must contain at least 2 characters.');
      return;
    }

    if (oldRoom.toLowerCase() === newRoom.toLowerCase()) {
      setError('Previous and new classrooms cannot be the same.');
      return;
    }

    if (!day || !oldRoom || !newRoom || !time) {
      setError('Please complete all notification fields.');
      return;
    }

    setPublishing(true);
    try {
      const res = await createNotification({
        subject,
        day,
        oldRoom,
        newRoom,
        time,
        targetSection,
      });
      setNotifications((prev) => [res.data, ...prev]);
      setSuccess('Classroom update published successfully!');
      form.reset();
    } catch (err) {
      setError(extractApiError(err, 'Failed to publish classroom update.'));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <AppLayout
      title="Classroom Updates"
      subtitle="Stay informed about room changes, class notices, and schedule announcements."
      headerActions={
        <Link to="/timetable" className="secondary-btn">
          View Class Timetable →
        </Link>
      }
    >
      {success && <div className="booking-success">{success}</div>}
      {error && <div className="error-banner">{error}</div>}

      <div className="complaint-tracking-summary">
        <div className="tracking-stat">
          <h3>Total Notices</h3>
          <h2>{loading ? '—' : notifications.length}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Filtered Results</h3>
          <h2>{loading ? '—' : filteredNotifications.length}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Sections Covered</h3>
          <h2>{loading ? '—' : sections.length}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Unread Alerts</h3>
          <h2>{loading ? '—' : notifications.filter((n) => !n.readFlag).length}</h2>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search notices by subject, room, or section..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
        >
          <option value="">All Sections</option>
          {sections.map((sec) => (
            <option key={sec} value={sec}>
              {sec}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p>Loading classroom updates...</p>
      ) : filteredNotifications.length === 0 ? (
        <div className="empty-state-box">
          <p>No classroom announcements or room changes match your filter.</p>
        </div>
      ) : (
        <div className="booking-list">
          {filteredNotifications.map((n) => (
            <div className="dashboard-card" key={n.id}>
              <h3>Room &amp; Class Notice ({n.targetSection})</h3>
              <p>{n.message}</p>
              <p style={{ marginTop: 'auto', fontSize: '13px' }}>
                <strong>Published:</strong> {formatDateTime(n.createdAt)}
              </p>
            </div>
          ))}
        </div>
      )}

      {isAdmin && (
        <div className="issue-card" style={{ marginTop: '45px' }}>
          <h2>Publish Classroom Change</h2>
          <p>Broadcast a room change or class notice to students and staff.</p>

          <form onSubmit={handlePublish}>
            <label>Subject</label>
            <input
              type="text"
              name="subject"
              placeholder="Enter subject name"
              minLength={2}
              required
            />

            <label>Target Section</label>
            <input
              type="text"
              name="targetSection"
              placeholder="Example: CSE-A or ALL"
              defaultValue="ALL"
            />

            <label>Day</label>
            <select name="day" required defaultValue="">
              <option value="" disabled>Select day</option>
              <option>Monday</option>
              <option>Tuesday</option>
              <option>Wednesday</option>
              <option>Thursday</option>
              <option>Friday</option>
            </select>

            <label>Previous Classroom</label>
            <input
              type="text"
              name="oldRoom"
              placeholder="Example: Room 201"
              required
            />

            <label>New Classroom</label>
            <input
              type="text"
              name="newRoom"
              placeholder="Example: Room 305"
              required
            />

            <label>Updated Time</label>
            <input type="time" name="time" required />

            <button type="submit" disabled={publishing}>
              {publishing ? 'Publishing...' : 'Publish Notification'}
            </button>
          </form>
        </div>
      )}
    </AppLayout>
  );
}

export default ClassroomUpdates;
