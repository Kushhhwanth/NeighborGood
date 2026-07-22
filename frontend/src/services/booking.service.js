import api from "./api";

// Book donation
export const bookDonation = (donationId) =>
  api.post(`/receiver/book/${donationId}`);

// Get my bookings
export const getMyBookings = () =>
  api.get("/receiver/my-bookings");

// Mark as collected (FIXED)
export const markPickedUp = (donationId) =>
  api.patch(`/receiver/collect/${donationId}`);