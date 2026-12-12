import API from './api';

export const getCategories = () => {
  return API.get('/categories');
};

export const submitComplaint = (complaintData) => {
  return API.post('/issues', complaintData);
};

export const getComplaints = (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  return API.get('/issues', { params: cleanParams });
};

export const getComplaintById = (id) => {
  return API.get(`/issues/${id}`);
};

export const getComplaintStats = () => {
  return API.get('/issues/stats');
};

export const getComplaintHistory = (id) => {
  return API.get(`/issues/${id}/history`);
};

export const assignComplaint = (id, staffUserId, note = '') => {
  return API.post(`/issues/${id}/assign`, { staffUserId, note });
};

export const updateComplaintPriority = (id, priority, remarks = '') => {
  return API.patch(`/issues/${id}/priority`, { priority, remarks });
};

export const updateComplaintStatus = (id, status, remarks = '') => {
  return API.patch(`/issues/${id}/status`, { status, remarks });
};
