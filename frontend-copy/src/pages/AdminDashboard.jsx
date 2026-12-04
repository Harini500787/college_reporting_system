
import { useState } from 'react';
import '../App.css';

function AdminDashboard() {
  const [complaints, setComplaints] = useState([
    { id: 101, issue: 'Projector not working', category: 'Classroom', priority: 'High', status: 'Pending', staff: 'Not Assigned' },
    { id: 102, issue: 'Water leakage', category: 'Maintenance', priority: 'Medium', status: 'In Progress', staff: 'Staff 1' },
    { id: 103, issue: 'Broken classroom fan', category: 'Electrical', priority: 'Low', status: 'Resolved', staff: 'Staff 2' },
    { id: 104, issue: 'Washroom cleaning', category: 'Cleanliness', priority: 'High', status: 'Pending', staff: 'Not Assigned' },
  ]);

  const [bookings, setBookings] = useState([
    { id: 1, event: 'Annual Club Meeting', hall: 'Seminar Hall', date: '2026-12-15', status: 'Pending' },
    { id: 2, event: 'Technical Workshop', hall: 'Auditorium', date: '2026-12-18', status: 'Pending' },
  ]);

  const [notifications, setNotifications] = useState([
    {
      id: 1,
      subject: 'Java',
      day: 'Monday',
      oldRoom: 'Room 201',
      newRoom: 'Room 305',
      time: '8:30 AM',
    },
  ]);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const staffMembers = ['Staff 1', 'Staff 2', 'Staff 3'];

  const updateComplaintStatus = (id, status) => {
    setComplaints((previous) =>
      previous.map((complaint) =>
        complaint.id === id ? { ...complaint, status } : complaint
      )
    );
    setSuccessMessage('Complaint status updated successfully!');
    setErrorMessage('');
  };

  const assignStaff = (id, staff) => {
    setComplaints((previous) =>
      previous.map((complaint) =>
        complaint.id === id ? { ...complaint, staff } : complaint
      )
    );
    setSuccessMessage('Staff assignment updated successfully!');
    setErrorMessage('');
  };

  const updateBookingStatus = (id, status) => {
    setBookings((previous) =>
      previous.map((booking) =>
        booking.id === id ? { ...booking, status } : booking
      )
    );
    setSuccessMessage(`Booking ${status.toLowerCase()} successfully!`);
    setErrorMessage('');
  };

  const handleNotificationSubmit = (e) => {
    e.preventDefault();

    setSuccessMessage('');
    setErrorMessage('');

    const formData = new FormData(e.currentTarget);

    const subject = formData.get('subject').trim();
    const day = formData.get('day');
    const oldRoom = formData.get('oldRoom').trim();
    const newRoom = formData.get('newRoom').trim();
    const time = formData.get('time');

    if (subject.length < 2) {
      setErrorMessage('Subject must contain at least 2 characters.');
      return;
    }

    if (oldRoom.toLowerCase() === newRoom.toLowerCase()) {
      setErrorMessage('Previous and new classrooms cannot be the same.');
      return;
    }

    if (!day || !oldRoom || !newRoom || !time) {
      setErrorMessage('Please complete all notification fields.');
      return;
    }

    const newNotification = {
      id: Date.now(),
      subject,
      day,
      oldRoom,
      newRoom,
      time,
    };

    setNotifications((previous) => [
      newNotification,
      ...previous,
    ]);

    setSuccessMessage('Classroom change notification published successfully!');
    e.currentTarget.reset();
  };

  const totalComplaints = complaints.length;
  const pendingComplaints = complaints.filter(
    (item) => item.status === 'Pending'
  ).length;
  const resolvedComplaints = complaints.filter(
    (item) => item.status === 'Resolved'
  ).length;
  const pendingBookings = bookings.filter(
    (booking) => booking.status === 'Pending'
  ).length;

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="logo">OneSpace Admin</div>
        <div className="nav-links">
          <a href="/">Home</a>
          <a href="/login">Logout</a>
        </div>
      </nav>

      <div className="dashboard-content">
        <h1>Admin Dashboard</h1>
        <p>Manage complaints and campus activities from one place.</p>

        {successMessage && (
          <div className="booking-success">{successMessage}</div>
        )}

        {errorMessage && (
          <p style={{ color: 'red', margin: '15px 0' }}>
            {errorMessage}
          </p>
        )}

        <div className="admin-stats">
          <div className="stat-card">
            <h3>Total Complaints</h3>
            <h2>{totalComplaints}</h2>
          </div>
          <div className="stat-card">
            <h3>Pending Complaints</h3>
            <h2>{pendingComplaints}</h2>
          </div>
          <div className="stat-card">
            <h3>Resolved Complaints</h3>
            <h2>{resolvedComplaints}</h2>
          </div>
        </div>

        <h2 className="admin-section-title">Complaint Management</h2>

        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Issue</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Assign Staff</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((complaint) => (
                <tr key={complaint.id}>
                  <td>{complaint.id}</td>
                  <td>{complaint.issue}</td>
                  <td>{complaint.category}</td>
                  <td>{complaint.priority}</td>
                  <td>
                    <select
                      value={complaint.staff}
                      onChange={(e) => assignStaff(complaint.id, e.target.value)}
                    >
                      <option value="Not Assigned">Not Assigned</option>
                      {staffMembers.map((staff) => (
                        <option key={staff} value={staff}>{staff}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      value={complaint.status}
                      onChange={(e) => updateComplaintStatus(complaint.id, e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="admin-section-title">Hall Booking Management</h2>

        <div className="booking-list">
          {bookings.map((booking) => (
            <div className="dashboard-card" key={booking.id}>
              <h3>{booking.event}</h3>
              <p><strong>Hall:</strong> {booking.hall}</p>
              <p><strong>Date:</strong> {booking.date}</p>
              <p><strong>Status:</strong> {booking.status}</p>

              {booking.status === 'Pending' && (
                <div>
                  <button onClick={() => updateBookingStatus(booking.id, 'Approved')}>
                    Approve
                  </button>
                  <button onClick={() => updateBookingStatus(booking.id, 'Rejected')}>
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <p style={{ marginTop: '25px', marginBottom: '25px' }}>
          <strong>Pending Booking Requests:</strong> {pendingBookings}
        </p>

        <h2 className="admin-section-title">Publish Classroom Change</h2>

        <div className="issue-card">
          <h2>Classroom Change Notification</h2>
          <p>Publish room change information for students and staff.</p>

          <form onSubmit={handleNotificationSubmit}>
            <label>Subject</label>
            <input
              type="text"
              name="subject"
              placeholder="Enter subject name"
              minLength={2}
              required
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
            <input
              type="time"
              name="time"
              required
            />

            <button type="submit">Publish Notification</button>
          </form>
        </div>

        <h2 className="admin-section-title">Published Classroom Notifications</h2>

        <div className="booking-list">
          {notifications.map((notification) => (
            <div className="dashboard-card" key={notification.id}>
              <h3>{notification.subject} – Room Change</h3>
              <p><strong>Day:</strong> {notification.day}</p>
              <p><strong>Old Room:</strong> {notification.oldRoom}</p>
              <p><strong>New Room:</strong> {notification.newRoom}</p>
              <p><strong>Updated:</strong> {notification.time}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
