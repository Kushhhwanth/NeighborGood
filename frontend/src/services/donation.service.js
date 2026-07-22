import api from "./api";

export const postDonation = (formData) =>
  api.post("/donations", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const getMyDonations = () =>
  api.get("/donations/my");

export const updateDonation = (id, data) =>
  api.patch(`/donations/${id}`, data);

export const deleteDonation = (id) =>
  api.delete(`/donations/${id}`);

export const getNearby = (params = {}) =>
  api.get("/receiver/nearby", { params });
