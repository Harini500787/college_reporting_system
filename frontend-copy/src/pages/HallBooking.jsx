
import { useState } from 'react';
import '../App.css';

function HallBooking() {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [bookings, setBookings] = useState([
    {
      id: 1,
      eventName: 'Annual Club Meeting',
      hall: 'Seminar Hall',
      date: '2026-12-15',
      startTime: '',
      endTime: '',
      equipment: '',
      status: 'Pending Approval'
    }
  ]);

  const today = new Date();

  const todayDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');

  const currentTime = [
    String(today.getHours()).padStart(2, '0'),
    String(today.getMinutes()).padStart(2, '0')
  ].join(':');

  const handleSubmit = (e) => {
    e.preventDefault();

    setSuccessMessage('');
    setErrorMessage('');

    const form = e.currentTarget;
    const formData = new FormData(form);

    const eventName = formData.get('eventName').trim();
    const hall = formData.get('hall');
    const equipment = formData.get('equipment').trim();

    if (eventName.length < 3) {
      setErrorMessage('Event name must contain at least 3 characters.');
      return;
    }

    if (!hall || !bookingDate || !startTime || !endTime) {
      setErrorMessage('Please complete all required fields.');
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

    const hasConflict = bookings.some((booking) => {
      if (
        booking.hall !== hall ||
        booking.date !== bookingDate ||
        !booking.startTime ||
        !booking.endTime
      ) {
        return false;
      }

      return (
        startTime < booking.endTime &&
        endTime > booking.startTime
      );
    });

    if (hasConflict) {
      setErrorMessage(
        'This hall is already booked during the selected time. Please choose another time.'
      );
      return;
    }

    const newBooking = {
      id: Date.now(),
      eventName,
      hall,
      date: bookingDate,
      startTime,
      endTime,
      equipment,
      status: 'Pending Approval'
    };

    setBookings((previousBookings) => [
      ...previousBookings,
      newBooking
    ]);

    setSuccessMessage(
      'Your hall booking request has been submitted successfully!'
    );

    setStartTime('');
    setEndTime('');
    setBookingDate('');
    form.reset();
  };

  const cancelBooking = (id) => {
    const confirmCancel = window.confirm(
      'Are you sure you want to cancel this booking?'
    );

    if (confirmCancel) {
      setBookings((previousBookings) =>
        previousBookings.filter((booking) => booking.id !== id)
      );
    }
  };

  const formatDate = (date) => {
    if (!date) return '';

    return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="logo">OneSpace</div>

        <div className="nav-links">
          <a href="/student-dashboard">Dashboard</a>
          <a href="/login">Logout</a>
        </div>
      </nav>

      <div className="dashboard-content">
        <h1>Hall Booking</h1>

        <p>
          Find available halls and request bookings for college events.
        </p>

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <h3>Seminar Hall</h3>
            <p>Capacity: 200 people</p>
            <p>Equipment: Projector, Speakers, Microphone</p>
            <strong>Available for booking</strong>
          </div>

          <div className="dashboard-card">
            <h3>Auditorium</h3>
            <p>Capacity: 500 people</p>
            <p>Equipment: Stage, Sound System, Projector</p>
            <strong>Available for booking</strong>
          </div>

          <div className="dashboard-card">
            <h3>Conference Room</h3>
            <p>Capacity: 50 people</p>
            <p>Equipment: Projector, Whiteboard</p>
            <strong>Available for booking</strong>
          </div>
        </div>

        <div className="login-card issue-card">
          <h2>Request Hall Booking</h2>

          <p>Enter your event and booking details.</p>

          {successMessage && (
            <div className="booking-success">
              {successMessage}
            </div>
          )}

          {errorMessage && (
            <p style={{ color: 'red', marginBottom: '15px' }}>
              {errorMessage}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <label>Event Name</label>
            <input
              type="text"
              name="eventName"
              placeholder="Enter event name"
              minLength={3}
              required
            />

            <label>Select Hall</label>
            <select name="hall" required defaultValue="">
              <option value="" disabled>Select a hall</option>
              <option value="Seminar Hall">Seminar Hall</option>
              <option value="Auditorium">Auditorium</option>
              <option value="Conference Room">Conference Room</option>
            </select>

            <label>Booking Date</label>
            <input
              type="date"
              name="bookingDate"
              min={todayDate}
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              required
            />

            <label>Start Time</label>
            <input
              type="time"
              name="startTime"
              min={bookingDate === todayDate ? currentTime : undefined}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />

            <label>End Time</label>
            <input
              type="time"
              name="endTime"
              min={startTime || undefined}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />

            <label>Required Equipment</label>
            <textarea
              name="equipment"
              rows="3"
              placeholder="Example: Projector, microphone, speakers"
            />

            <button type="submit">
              Submit Booking Request
            </button>
          </form>
        </div>

        <h2 className="admin-section-title">
          My Booking Status
        </h2>

        <div className="booking-list">
          {bookings.length === 0 ? (
            <p>No booking requests found.</p>
          ) : (
            bookings.map((booking) => (
              <div
                className="dashboard-card booking-status-card"
                key={booking.id}
              >
                <h3>{booking.eventName}</h3>

                <p>Hall: {booking.hall}</p>

                <p>Date: {formatDate(booking.date)}</p>

                {booking.startTime && (
                  <p>
                    Time: {booking.startTime} - {booking.endTime}
                  </p>
                )}

                {booking.equipment && (
                  <p>Equipment: {booking.equipment}</p>
                )}

                <p className="booking-pending">
                  Status: {booking.status}
                </p>

                {booking.status === 'Pending Approval' && (
                  <button
                    className="cancel-booking-btn"
                    onClick={() => cancelBooking(booking.id)}
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default HallBooking;
