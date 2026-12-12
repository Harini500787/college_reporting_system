import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import { extractApiError } from '../services/api';
import {
  cancelBooking,
  createBooking,
  getEquipment,
  getMyBookings,
  getVenues,
} from '../services/bookingService';
import {
  formatDateTime,
  formatStatusLabel,
  getStatusClass,
} from '../utils/formatters';
import '../App.css';

function HallBooking() {
  const [venues, setVenues] = useState([]);
  const [equipmentList, setEquipmentList] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingTab, setBookingTab] = useState('ACTIVE');

  const [eventTitle, setEventTitle] = useState('');
  const [venueId, setVenueId] = useState('');
  const [equipmentId, setEquipmentId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [bookingDate, setBookingDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const today = new Date();
  const todayDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  const currentTime = [
    String(today.getHours()).padStart(2, '0'),
    String(today.getMinutes()).padStart(2, '0'),
  ].join(':');

  useEffect(() => {
    let active = true;
    Promise.all([getVenues(), getEquipment(), getMyBookings()])
      .then(([venueRes, eqRes, myBookingRes]) => {
        if (!active) return;
        setVenues(venueRes.data || []);
        setEquipmentList(eqRes.data || []);
        setBookings(myBookingRes.data || []);
        setErrorMessage('');
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(extractApiError(err, 'Unable to load venues and bookings.'));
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSuccessMessage('');
    setErrorMessage('');

    if (eventTitle.trim().length < 3) {
      setErrorMessage('Event name must contain at least 3 characters.');
      return;
    }

    if (!venueId && !equipmentId) {
      setErrorMessage('Please select a hall or equipment.');
      return;
    }

    if (!bookingDate || !startTime || !endTime) {
      setErrorMessage('Please complete booking date, start time, and end time.');
      return;
    }

    if (bookingDate < todayDate) {
      setErrorMessage('Booking date cannot be in the past.');
      return;
    }

    if (bookingDate === todayDate && startTime <= currentTime) {
      setErrorMessage('Please select a future start time.');
      return;
    }

    if (endTime <= startTime) {
      setErrorMessage('End time must be later than start time.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createBooking({
        eventTitle: eventTitle.trim(),
        venueId: venueId ? Number(venueId) : null,
        equipmentId: equipmentId ? Number(equipmentId) : null,
        quantity: equipmentId ? Number(quantity) : 1,
        startTime: `${bookingDate}T${startTime}:00`,
        endTime: `${bookingDate}T${endTime}:00`,
      });

      setBookings((prev) => [...prev, res.data]);
      setBookingTab('ACTIVE');
      setSuccessMessage('Your hall booking request has been submitted for approval!');
      setEventTitle('');
      setVenueId('');
      setEquipmentId('');
      setQuantity(1);
      setBookingDate('');
      setStartTime('');
      setEndTime('');
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to submit booking request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (id) => {
    const confirmCancel = window.confirm(
      'Are you sure you want to cancel this booking?'
    );
    if (!confirmCancel) return;

    setErrorMessage('');
    setSuccessMessage('');
    setCancellingId(id);
    try {
      const res = await cancelBooking(id);
      setBookings((prev) =>
        prev.map((booking) => (booking.id === id ? res.data : booking))
      );
      setSuccessMessage('Booking cancelled successfully.');
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Failed to cancel booking.'));
    } finally {
      setCancellingId(null);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    if (bookingTab === 'ACTIVE') {
      return b.status === 'PENDING' || b.status === 'APPROVED';
    }
    if (bookingTab === 'HISTORY') {
      return b.status === 'REJECTED' || b.status === 'CANCELLED' || new Date(b.endTime) < new Date();
    }
    return true;
  });

  return (
    <AppLayout
      title="Hall Booking"
      subtitle="Check available campus halls and equipment, submit requests, and track your booking status."
      headerActions={
        <Link to="/club-events" className="secondary-btn">
          Explore Club Events →
        </Link>
      }
    >
      {loading ? (
        <p>Loading available halls...</p>
      ) : (
        <div className="dashboard-grid">
          {venues.map((venue) => (
            <div className="dashboard-card" key={venue.id}>
              <h3>{venue.name}</h3>
              <p>Building: {venue.building || 'Campus'}</p>
              <p>Capacity: {venue.capacity} people</p>
              <strong>Available for booking</strong>
            </div>
          ))}
        </div>
      )}

      <div className="login-card issue-card">
        <h2>Request Hall Booking</h2>
        <p>Enter your event and venue booking details.</p>

        {successMessage && <div className="booking-success">{successMessage}</div>}
        {errorMessage && <div className="error-banner">{errorMessage}</div>}

        <form onSubmit={handleSubmit}>
          <label>Event Name</label>
          <input
            type="text"
            placeholder="Enter event name"
            value={eventTitle}
            onChange={(e) => setEventTitle(e.target.value)}
            minLength={3}
            required
          />

          <label>Select Hall</label>
          <select value={venueId} onChange={(e) => setVenueId(e.target.value)}>
            <option value="">Select a hall (optional if booking equipment)</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} (Capacity: {v.capacity})
              </option>
            ))}
          </select>

          <label>Booking Date</label>
          <input
            type="date"
            min={todayDate}
            value={bookingDate}
            onChange={(e) => setBookingDate(e.target.value)}
            required
          />

          <label>Start Time</label>
          <input
            type="time"
            min={bookingDate === todayDate ? currentTime : undefined}
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />

          <label>End Time</label>
          <input
            type="time"
            min={startTime || undefined}
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />

          <label>Required Equipment (Optional)</label>
          <select value={equipmentId} onChange={(e) => setEquipmentId(e.target.value)}>
            <option value="">None</option>
            {equipmentList.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.name} (Available stock: {eq.totalQuantity})
              </option>
            ))}
          </select>

          {equipmentId && (
            <>
              <label>Equipment Quantity</label>
              <input
                type="number"
                min={1}
                max={20}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </>
          )}

          <button type="submit" disabled={submitting || loading}>
            {submitting ? 'Submitting...' : 'Submit Booking Request'}
          </button>
        </form>
      </div>

      <h2 className="admin-section-title">My Bookings &amp; History</h2>

      <div className="day-selector" style={{ marginTop: '12px' }}>
        <button
          type="button"
          className={bookingTab === 'ACTIVE' ? 'active-day' : ''}
          onClick={() => setBookingTab('ACTIVE')}
        >
          Active Requests
        </button>
        <button
          type="button"
          className={bookingTab === 'HISTORY' ? 'active-day' : ''}
          onClick={() => setBookingTab('HISTORY')}
        >
          Past / Cancelled History
        </button>
        <button
          type="button"
          className={bookingTab === 'ALL' ? 'active-day' : ''}
          onClick={() => setBookingTab('ALL')}
        >
          All Bookings ({bookings.length})
        </button>
      </div>

      {loading ? (
        <p>Loading your bookings...</p>
      ) : filteredBookings.length === 0 ? (
        <div className="empty-state-box">
          <p>No booking records found in this view.</p>
        </div>
      ) : (
        <div className="booking-list">
          {filteredBookings.map((booking) => (
            <div className="dashboard-card booking-status-card" key={booking.id}>
              <h3>{booking.eventTitle}</h3>
              <p><strong>Hall:</strong> {booking.venueName || 'Equipment Only'}</p>
              {booking.equipmentName && (
                <p><strong>Equipment:</strong> {booking.equipmentName} (x{booking.quantity})</p>
              )}
              <p><strong>Start:</strong> {formatDateTime(booking.startTime)}</p>
              <p><strong>End:</strong> {formatDateTime(booking.endTime)}</p>
              <p style={{ marginTop: '10px' }}>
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

              {(booking.status === 'PENDING' || booking.status === 'APPROVED') && (
                <button
                  type="button"
                  className="cancel-booking-btn"
                  disabled={cancellingId === booking.id}
                  onClick={() => handleCancelBooking(booking.id)}
                >
                  {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

export default HallBooking;
