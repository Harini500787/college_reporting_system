import API from './api';

export const getTimetable = (section) => {
  return API.get('/timetable', { params: section ? { section } : {} });
};

export const createTimetableEntry = (entryData) => {
  return API.post('/timetable', entryData);
};

export const updateTimetableRoom = (id, roomNumber) => {
  return API.patch(`/timetable/${id}/room`, { roomNumber });
};

export const getNotifications = (section) => {
  return API.get('/timetable/notifications', { params: section ? { section } : {} });
};

export const createNotification = (notificationData) => {
  return API.post('/timetable/notifications', notificationData);
};
