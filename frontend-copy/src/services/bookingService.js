import API from './api';

export const getVenues = () => {
  return API.get('/venues');
};

export const getEquipment = () => {
  return API.get('/equipment');
};

export const createBooking = (bookingData) => {
  return API.post('/bookings', bookingData);
};

export const getBookings = () => {
  return API.get('/bookings');
};

export const getMyBookings = () => {
  return API.get('/bookings/my');
};

export const updateBookingStatus = (id, status) => {
  return API.patch(`/bookings/${id}/status`, { status });
};

export const cancelBooking = (id) => {
  return API.patch(`/bookings/${id}/cancel`);
};
