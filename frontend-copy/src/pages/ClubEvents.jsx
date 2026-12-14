import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/authContextValue';
import { extractApiError } from '../services/api';
import { getBookings, getVenues, updateBookingStatus } from '../services/bookingService';
import {
  formatDateTime,
  formatStatusLabel,
  getStatusClass,
} from '../utils/formatters';
import '../App.css';

function ClubEvents() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [search, setSearch] = useState('');
  const [venueFilter, setVenueFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('APPROVED');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getBookings(), getVenues()])
      .then(([bookingsRes, venuesRes]) => {
        if (!active) return;
        setEvents(bookingsRes.data || []);
        setVenues(venuesRes.data || []);
        setError('');
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, 'Unable to load campus events.'));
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
  }, []);

  const handleEventStatus = async (eventId, status) => {
    const actionWord = status === 'APPROVED' ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${actionWord} this club event?`)) {
      return;
    }

    setError('');
    setSuccess('');
    setBusyId(eventId);
    try {
      const res = await updateBookingStatus(eventId, status);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? res.data : ev)));
      setSuccess(`Event ${status.toLowerCase()} successfully.`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update event status.'));
    } finally {
      setBusyId(null);
    }
  };

  const scheduledEvents = useMemo(() => {
    return events.filter((ev) => {
      if (ev.status === 'CANCELLED' || ev.status === 'REJECTED') {
        return false;
      }
      if (statusFilter && ev.status !== statusFilter) {
        return false;
      }
      if (venueFilter && String(ev.venueId) !== venueFilter) {
        return false;
      }
      const term = search.trim().toLowerCase();
      if (!term) return true;
      return (
        (ev.eventTitle || '').toLowerCase().includes(term) ||
        (ev.venueName || '').toLowerCase().includes(term) ||
        (ev.bookedByName || '').toLowerCase().includes(term)
      );
    });
  }, [events, statusFilter, venueFilter, search]);

  const approvedCount = events.filter((e) => e.status === 'APPROVED').length;
  const pendingCount = events.filter((e) => e.status === 'PENDING').length;

  return (
    <AppLayout
      title="Club Events & Campus Activities"
      subtitle="Browse upcoming scheduled club events, event venues, organizers, and timings."
      headerActions={
        <Link to="/hall-booking" className="primary-btn" style={{ padding: '10px 18px', fontSize: '14px' }}>
          Book a Hall for an Event
        </Link>
      }
    >
      {success && <div className="booking-success">{success}</div>}
      {error && <div className="error-banner">{error}</div>}

      <div className="complaint-tracking-summary">
        <div className="tracking-stat">
          <h3>Approved Events</h3>
          <h2>{loading ? '—' : approvedCount}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Pending Approval</h3>
          <h2>{loading ? '—' : pendingCount}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Campus Venues</h3>
          <h2>{loading ? '—' : venues.length}</h2>
        </div>
        <div className="tracking-stat">
          <h3>Matching Results</h3>
          <h2>{loading ? '—' : scheduledEvents.length}</h2>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search events by title, hall, or organizer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="APPROVED">Approved Events</option>
          <option value="PENDING">Pending Approval</option>
          <option value="">All Scheduled Events</option>
        </select>
        <select
          value={venueFilter}
          onChange={(e) => setVenueFilter(e.target.value)}
        >
          <option value="">All Venues</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p>Loading campus events...</p>
      ) : scheduledEvents.length === 0 ? (
        <div className="empty-state-box">
          <p>No scheduled club events found for the selected filters.</p>
          <p style={{ marginTop: '10px', fontSize: '14px' }}>
            Planning a college event?{' '}
            <Link to="/hall-booking" style={{ color: 'var(--heading-color)', fontWeight: 700, textDecoration: 'underline' }}>
              Request a hall booking
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="booking-list">
          {scheduledEvents.map((ev) => (
            <div className="dashboard-card" key={ev.id}>
              <h3>{ev.eventTitle}</h3>
              <p>
                <strong>Venue:</strong> {ev.venueName || 'Campus Equipment Event'}
                {ev.venueBuilding ? ` (${ev.venueBuilding})` : ''}
              </p>
              {ev.venueCapacity && (
                <p><strong>Capacity:</strong> {ev.venueCapacity} seats</p>
              )}
              <p><strong>Organizer:</strong> {ev.bookedByName || 'Student / Club'}</p>
              <p><strong>Starts:</strong> {formatDateTime(ev.startTime)}</p>
              <p><strong>Ends:</strong> {formatDateTime(ev.endTime)}</p>
              {ev.equipmentName && (
                <p><strong>Equipment:</strong> {ev.equipmentName} (x{ev.quantity})</p>
              )}
              <p style={{ marginTop: 'auto', paddingTop: '10px' }}>
                <span
                  className={`complaint-status ${getStatusClass(
                    ev.status === 'APPROVED' ? 'RESOLVED' : 'OPEN'
                  )}`}
                >
                  {formatStatusLabel(ev.status)}
                </span>
              </p>

              {isAdmin && ev.status === 'PENDING' && (
                <div>
                  <button
                    type="button"
                    disabled={busyId === ev.id}
                    onClick={() => handleEventStatus(ev.id, 'APPROVED')}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="cancel-booking-btn"
                    disabled={busyId === ev.id}
                    onClick={() => handleEventStatus(ev.id, 'REJECTED')}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

export default ClubEvents;
