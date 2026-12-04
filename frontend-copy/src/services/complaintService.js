
import API from './api';

export const submitComplaint = (complaintData) => {
  return API.post('/complaints', complaintData);
};

export const getComplaints = () => {
  return API.get('/complaints');
};

export const updateComplaintStatus = (id, status) => {
  return API.put(`/complaints/${id}/status`, { status });
};

export const assignComplaint = (id, staffId) => {
  return API.put(`/complaints/${id}/assign`, { staffId });
};
