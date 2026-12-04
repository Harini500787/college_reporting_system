
import API from './api';

export const createBooking = (bookingData) => {
  return API.post('/bookings', bookingData);
};

export const getBookings = () => {
  return API.get('/bookings');
};

export const updateBookingStatus = (id, status) => {
  return API.put(`/bookings/${id}/status`, { status });
};

export const cancelBooking = (id) => {
  return API.delete(`/bookings/${id}`);
};
