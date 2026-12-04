
import { useState } from 'react';
import '../App.css';

function Timetable() {
  const [selectedDay, setSelectedDay] = useState('Monday');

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
        <h1>My Timetable</h1>
        <p>View your weekly class schedule and classroom details.</p>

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

export default Timetable;
