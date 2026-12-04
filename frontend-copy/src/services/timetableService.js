
import API from './api';

export const getTimetable = () => {
  return API.get('/timetable');
};

export const getNotifications = () => {
  return API.get('/notifications');
};

export const createNotification = (notificationData) => {
  return API.post('/notifications', notificationData);
};
