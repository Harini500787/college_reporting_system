
import { useState } from 'react';
import '../App.css';

function TrackComplaints() {
  const [complaints] = useState([
    {
      id: 'CMP101',
      title: 'Broken Classroom Fan',
      category: 'Maintenance',
      date: '2026-12-01',
      status: 'Pending',
      remarks: 'Awaiting staff review',
    },
    {
      id: 'CMP102',
      title: 'Wi-Fi Not Working',
      category: 'Network',
      date: '2026-12-02',
      status: 'In Progress',
      remarks: 'Technical team has been assigned',
    },
    {
      id: 'CMP103',
      title: 'Water Leakage in Washroom',
      category: 'Plumbing',
      date: '2026-11-28',
      status: 'Resolved',
      remarks: 'Repair completed successfully',
    },
  ]);

  const getStatusClass = (status) => {
    if (status === 'Resolved') return 'status-resolved';
    if (status === 'In Progress') return 'status-progress';
    return 'status-pending';
  };

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="logo">OneSpace</div>

        <div className="nav-links">
          <a href="/student-dashboard">Dashboard</a>
          <a href="/report">Submit Complaint</a>
          <a href="/login">Logout</a>
        </div>
      </nav>

      <div className="dashboard-content">
        <h1>Track My Complaints</h1>
        <p>View your submitted complaints and check their current status.</p>

        <div className="complaint-tracking-summary">
          <div className="tracking-stat">
            <h3>Total Complaints</h3>
            <h2>{complaints.length}</h2>
          </div>

          <div className="tracking-stat">
            <h3>Pending</h3>
            <h2>
              {complaints.filter((c) => c.status === 'Pending').length}
            </h2>
          </div>

          <div className="tracking-stat">
            <h3>In Progress</h3>
            <h2>
              {complaints.filter((c) => c.status === 'In Progress').length}
            </h2>
          </div>

          <div className="tracking-stat">
            <h3>Resolved</h3>
            <h2>
              {complaints.filter((c) => c.status === 'Resolved').length}
            </h2>
          </div>
        </div>

        <h2 className="admin-section-title">My Submitted Complaints</h2>

        <div className="complaint-table">
          <table>
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Issue Title</th>
                <th>Category</th>
                <th>Submitted Date</th>
                <th>Status</th>
                <th>Admin Remarks</th>
              </tr>
            </thead>

            <tbody>
              {complaints.map((complaint) => (
                <tr key={complaint.id}>
                  <td>{complaint.id}</td>
                  <td>{complaint.title}</td>
                  <td>{complaint.category}</td>
                  <td>{complaint.date}</td>
                  <td>
                    <span className={`complaint-status ${getStatusClass(complaint.status)}`}>
                      {complaint.status}
                    </span>
                  </td>
                  <td>{complaint.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="tracking-note">
          This page currently displays sample complaints for demonstration.
        </p>
      </div>
    </div>
  );
}

export default TrackComplaints;
