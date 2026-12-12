import API from './api';

export const loginUser = (credentials) => {
  return API.post('/auth/login', credentials);
};

export const registerStudent = (studentData) => {
  return API.post('/auth/register', studentData);
};

export const registerStaff = (staffData) => {
  return API.post('/auth/register-staff', staffData);
};

export const checkStaffStatus = (email) => {
  return API.get('/auth/staff-status', { params: { email } });
};

export const getMyProfile = () => {
  return API.get('/users/profile');
};

export const updateMyProfile = (profileData) => {
  return API.put('/users/profile', profileData);
};

export const changeMyPassword = (passwordData) => {
  return API.put('/users/change-password', passwordData);
};

export const getStaffMembers = () => {
  return API.get('/users/staff');
};

export const getStaffRequests = (status = '', search = '') => {
  const params = {};
  if (status) params.status = status;
  if (search && search.trim()) params.search = search.trim();
  return API.get('/admin/staff-requests', { params });
};

export const getStaffRequestSummary = () => {
  return API.get('/admin/staff-requests/summary');
};

export const getStaffRequestNotifications = () => {
  return API.get('/admin/staff-requests/notifications');
};

export const approveStaffRequest = (id) => {
  return API.patch(`/admin/staff-requests/${id}/approve`);
};

export const rejectStaffRequest = (id) => {
  return API.patch(`/admin/staff-requests/${id}/reject`);
};

export const updateStaffActiveStatus = (userId, active) => {
  return API.patch(`/users/staff/${userId}/status`, { active });
};

export const getAllUsers = () => {
  return API.get('/users');
};
