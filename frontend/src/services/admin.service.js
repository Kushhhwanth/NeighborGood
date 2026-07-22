import api from "./api";

const BASE = "/admin";

export const getPendingReceivers = () => {
  return api.get(`${BASE}/pending-receivers`);
};

export const approveReceiver = (userId) => {
  return api.patch(`${BASE}/approve/${userId}`);
};

export const rejectReceiver = (userId, reason) => {
  return api.patch(`${BASE}/reject/${userId}`, { reason });
};

export const getAllReceivers = () => {
  return api.get(`${BASE}/receivers`);
};

export const getAllDonors = () => {
  return api.get(`${BASE}/donors`);
};

export const deleteUser = (userId) => {
  return api.delete(`${BASE}/users/${userId}`);
};
