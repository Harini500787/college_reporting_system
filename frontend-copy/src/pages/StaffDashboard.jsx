
import { useState } from 'react';
import '../App.css';

function StaffDashboard() {
  const [complaints, setComplaints] = useState([
    {
      id: 1,
      title: 'Projector Not Working',
      category: 'Electrical',
      location: 'Room 201',
      priority: 'High',
      status: 'Pending',
    },
    {
      id: 2,
      title: 'Water Leakage',
      category: 'Maintenance',
      location: 'Block A',
      priority: 'Medium',
      status: 'In Progress',
    },
    {
      id: 3,
      title: 'Classroom Cleaning',
      category: 'Cleanliness',
      location: 'Room 105',
      priority: 'Low',
      status: 'Resolved',
    },
  ]);

  const [selectedDay, setSelectedDay] = useState('Monday');

  const updateStatus = (id, newStatus) => {
    setComplaints((previousComplaints) =>
      previousComplaints.map((complaint) =>
        complaint.id === id
          ? { ...complaint, status: newStatus }
          : complaint
      )
    );
  };

  const timetable = {
    Monday: ['Java', 'DBMS', 'Mathematics', 'Computer Networks', 'Python'],
    Tuesday: ['Python', 'Java', 'Operating Systems', 'DBMS', 'Mathematics'],
    Wednesday: ['Computer Networks', 'Mathematics', 'Python', 'Java', 'DBMS'],
    Thursday: ['DBMS', 'Operating Systems', 'Java', 'Mathematics', 'Python'],
    Friday: ['Python', 'Computer Networks', 'DBMS', 'Operating Systems', 'Java'],
  };

  const timeSlots = [
    '9:00 - 10:00',
    '10:00 - 11:00',
    '11:15 - 12:15',
    '1:00 - 2:00',
    '2:00 - 3:00',
  ];

  const totalComplaints = complaints.length;

  const pendingComplaints = complaints.filter(
    (complaint) => complaint.status === 'Pending'
  ).length;

  const resolvedComplaints = complaints.filter(
    (complaint) => complaint.status === 'Resolved'
  ).length;

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="logo">OneSpace</div>

        <div className="nav-links">
          <a href="/">Home</a>
          <a href="/login">Logout</a>
        </div>
      </nav>

      <div className="dashboard-content">
        <h1>Staff Dashboard</h1>
        <p>Welcome! Manage your assigned complaints and view class schedules.</p>

        <div className="admin-stats">
          <div className="dashboard-card">
            <h3>Assigned Complaints</h3>
            <h2>{totalComplaints}</h2>
          </div>

          <div className="dashboard-card">
            <h3>Pending</h3>
            <h2>{pendingComplaints}</h2>
          </div>

          <div className="dashboard-card">
            <h3>Resolved</h3>
            <h2>{resolvedComplaints}</h2>
          </div>
        </div>

        <h2 className="admin-section-title">
          My Assigned Complaints
        </h2>

        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Complaint</th>
                <th>Category</th>
                <th>Location</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {complaints.map((complaint) => (
                <tr key={complaint.id}>
                  <td>{complaint.id}</td>
                  <td>{complaint.title}</td>
                  <td>{complaint.category}</td>
                  <td>{complaint.location}</td>
                  <td>{complaint.priority}</td>
                  <td>
                    <select
                      value={complaint.status}
                      onChange={(e) =>
                        updateStatus(complaint.id, e.target.value)
                      }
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

        <h2 className="admin-section-title">
          Class Timetable
        </h2>

        <p>View the weekly class schedule.</p>

        <div className="day-selector">
          {Object.keys(timetable).map((day) => (
            <button
              key={day}
              className={selectedDay === day ? 'active-day' : ''}
              onClick={() => setSelectedDay(day)}
            >
              {day}
            </button>
          ))}
        </div>

        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Subject</th>
              </tr>
            </thead>

            <tbody>
              {timeSlots.map((time, index) => (
                <tr key={time}>
                  <td>{time}</td>
                  <td>{timetable[selectedDay][index]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="admin-section-title">
          Classroom Change Notifications
        </h2>

        <div className="dashboard-card">
          <h3>Room Change – Java</h3>
          <p>
            Monday Java class has been moved from Room 201 to Room 305.
          </p>
          <p><strong>Updated:</strong> 8:30 AM</p>
        </div>

      </div>
    </div>
  );
}

export default StaffDashboard;
