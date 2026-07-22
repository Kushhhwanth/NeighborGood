import api from "./api";

const BASE = "/payments";

export const createPayment = (data) => {
  return api.post(`${BASE}`, data);
};

export const createPaymentSession = (data) => {
  return createPayment(data);
};

export const getMyPayments = () => {
  return api.get(`${BASE}/my`);
};

export const getReceivedPayments = () => {
  return api.get(`${BASE}/received`);
};

export const getMyReceivedPayments = () => {
  return api.get(`${BASE}/received/me`);
};

export const verifyPaymentSession = (sessionId) => {
  return api.get(`${BASE}/verify`, {
    params: { session_id: sessionId },
  });
};
