
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import IssueReport from './pages/IssueReport';
import TrackComplaints from './pages/TrackComplaints';
import Timetable from './pages/Timetable';
import HallBooking from './pages/HallBooking';
import StaffDashboard from './pages/StaffDashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/student-dashboard" element={<StudentDashboard />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/report" element={<IssueReport />} />
        <Route path="/track-complaints" element={<TrackComplaints />} />
        <Route path="/timetable" element={<Timetable />} />
        <Route path="/hall-booking" element={<HallBooking />} />
        <Route path="/staff-dashboard" element={<StaffDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
