import '../App.css';

function StudentDashboard() {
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
        <h1>Student Dashboard</h1>
        <p>Welcome to OneSpace! Manage your campus activities in one place.</p>

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <h3>Submit Complaint</h3>
            <p>Report campus problems and issues.</p>
            <a href="/report">Open</a>
          </div>

          <div className="dashboard-card">
            <h3>Track Complaints</h3>
            <p>Check the status of your complaints.</p>
            <a href="/track-complaints">View</a>
          </div>

          <div className="dashboard-card">
            <h3>My Timetable</h3>
            <p>View your daily and weekly class schedule.</p>
            <a href="/timetable">View Timetable</a>
          </div>

          <div className="dashboard-card">
            <h3>Classroom Updates</h3>
            <p>Check classroom changes and notifications.</p>
            <a href="/timetable">View Updates</a>
          </div>

          <div className="dashboard-card">
            <h3>Club Events</h3>
            <p>Explore upcoming college club activities.</p>
            <a href="/hall-booking">Explore</a>
          </div>

          <div className="dashboard-card">
            <h3>Hall Booking</h3>
            <p>Check halls and submit booking requests.</p>
            <a href="/hall-booking">Book Hall</a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudentDashboard;
