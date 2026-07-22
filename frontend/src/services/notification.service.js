import api from "./api";

const BASE = "/notifications";

export const getMyNotifications = () =>
  api.get(`${BASE}/my`);

export const markRead = (id) =>
  api.patch(`${BASE}/read/${id}`);

export const markAllRead = () =>
  api.patch(`${BASE}/read-all`);

export const deleteNotification = (id) =>
  api.delete(`${BASE}/${id}`);