export const getPortalLabel = (role) => {
  switch (role) {
    case 'ADMIN':
      return 'Admin Portal';
    case 'STAFF':
      return 'Staff Portal';
    case 'STUDENT':
      return 'Student Portal';
    default:
      return 'Campus Portal';
  }
};

export const getPortalThemeClass = (role) => {
  switch (role) {
    case 'ADMIN':
      return 'portal-theme-admin';
    case 'STAFF':
      return 'portal-theme-staff';
    case 'STUDENT':
    default:
      return 'portal-theme-student';
  }
};

export const getPortalNavItems = (role) => {
  if (role === 'ADMIN') {
    return [
      { to: '/admin/dashboard', label: 'Admin Dashboard', icon: 'dashboard' },
      { to: '/track-complaints', label: 'All Complaints', icon: 'track' },
      { to: '/report', label: 'Report Issue', icon: 'report' },
      { to: '/timetable', label: 'Timetable Manager', icon: 'timetable' },
      { to: '/classroom-updates', label: 'Classroom Updates', icon: 'updates' },
      { to: '/hall-booking', label: 'Hall Bookings', icon: 'booking' },
      { to: '/club-events', label: 'Club Events', icon: 'events' },
      { to: '/notifications', label: 'Notifications', icon: 'notifications' },
      { to: '/profile', label: 'Admin Profile', icon: 'profile' },
    ];
  }

  if (role === 'STAFF') {
    return [
      { to: '/staff/dashboard', label: 'Staff Dashboard', icon: 'dashboard' },
      { to: '/timetable', label: 'Class Timetable', icon: 'timetable' },
      { to: '/classroom-updates', label: 'Classroom Updates', icon: 'updates' },
      { to: '/hall-booking', label: 'Hall Booking', icon: 'booking' },
      { to: '/club-events', label: 'Club Events', icon: 'events' },
      { to: '/notifications', label: 'Notifications', icon: 'notifications' },
      { to: '/profile', label: 'Profile', icon: 'profile' },
    ];
  }

  return [
    { to: '/student-dashboard', label: 'Student Dashboard', icon: 'dashboard' },
    { to: '/report', label: 'Report a Complaint', icon: 'report' },
    { to: '/track-complaints', label: 'My Complaints', icon: 'track' },
    { to: '/timetable', label: 'My Timetable', icon: 'timetable' },
    { to: '/classroom-updates', label: 'Classroom Updates', icon: 'updates' },
    { to: '/hall-booking', label: 'Hall Booking', icon: 'booking' },
    { to: '/club-events', label: 'Club Events', icon: 'events' },
    { to: '/notifications', label: 'Notifications', icon: 'notifications' },
    { to: '/profile', label: 'Profile', icon: 'profile' },
  ];
};
