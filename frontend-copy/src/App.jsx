
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeProvide';

import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentRegister from './pages/StudentRegister';
import StaffRegister from './pages/StaffRegister';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import StaffDashboard from './pages/StaffDashboard';
import IssueReport from './pages/IssueReport';
import TrackComplaints from './pages/TrackComplaints';
import Timetable from './pages/Timetable';
import ClassroomUpdates from './pages/ClassroomUpdates';
import HallBooking from './pages/HallBooking';
import ClubEvents from './pages/ClubEvents';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';



function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>

            {/* Public Routes */}
            <Route path="/" element={<Home />} />

            <Route path="/login" element={<Login />} />
            <Route path="/login/student" element={<Login defaultPortal="student" />} />
            <Route path="/login/staff" element={<Login defaultPortal="staff" />} />
            <Route path="/login/admin" element={<Login defaultPortal="admin" />} />

            <Route path="/register" element={<Register />} />
            <Route path="/register/student" element={<StudentRegister />} />
            <Route path="/register/staff" element={<StaffRegister />} />
            <Route path="/register/admin" element={<Navigate to="/login/admin" replace />} />

            {/* Student Dashboard */}
            <Route
              path="/student-dashboard"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />

            {/* Admin Dashboard */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin-dashboard"
              element={<Navigate to="/admin/dashboard" replace />}
            />

            {/* Staff Dashboard */}
            <Route
              path="/staff/dashboard"
              element={
                <ProtectedRoute allowedRoles={['STAFF']}>
                  <StaffDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/staff-dashboard"
              element={<Navigate to="/staff/dashboard" replace />}
            />

            {/* Complaint Management */}
            <Route
              path="/report"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
                  <IssueReport />
                </ProtectedRoute>
              }
            />

            <Route
              path="/track-complaints"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
                  <TrackComplaints />
                </ProtectedRoute>
              }
            />

            {/* Academic Features */}
            <Route
              path="/timetable"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'STAFF', 'ADMIN']}>
                  <Timetable />
                </ProtectedRoute>
              }
            />

            <Route
              path="/classroom-updates"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'STAFF', 'ADMIN']}>
                  <ClassroomUpdates />
                </ProtectedRoute>
              }
            />

            {/* Other Features */}
            <Route
              path="/hall-booking"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'STAFF', 'ADMIN']}>
                  <HallBooking />
                </ProtectedRoute>
              }
            />

            <Route
              path="/club-events"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'STAFF', 'ADMIN']}>
                  <ClubEvents />
                </ProtectedRoute>
              }
            />

            <Route
              path="/notifications"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'STAFF', 'ADMIN']}>
                  <Notifications />
                </ProtectedRoute>
              }
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'STAFF', 'ADMIN']}>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* 404 Route */}
            <Route path="*" element={<NotFound />} />

          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
