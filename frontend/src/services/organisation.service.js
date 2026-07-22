import api from "./api";

const BASE = "/organisations";

export const searchOrganisations = (params = {}) => {
  return api.get(`${BASE}/search`, { params });
};

export const getOrganisations = (params = {}) => {
  return api.get(`${BASE}`, { params });
};

export const getAllOrganisations = () => {
  return api.get(`${BASE}/all`);
};

export const getMyOrganisationApplication = () => {
  return api.get(`${BASE}/my-application`);
};

export const getNearbyOrganisations = (params = {}) => {
  return api.get(`${BASE}/nearby`, { params });
};

export const getOrganisationById = (id) => {
  return api.get(`${BASE}/${id}`);
};

export const createOrganisation = (data) => {
  return api.post(`${BASE}`, data);
};

export const applyOrganisation = (data) => {
  return api.post(`${BASE}/apply`, data);
};

export const updateOrganisation = (id, data) => {
  return api.patch(`${BASE}/${id}`, data);
};

export const deleteOrganisation = (id) => {
  return api.delete(`${BASE}/${id}`);
};

export const toggleActive = (id) => {
  return api.patch(`${BASE}/${id}/toggle-active`);
};

export const uploadOrganisationLogo = (id, file) => {
  const formData = new FormData();
  formData.append("image", file); // ⚠ must match backend field name

  return api.patch(`${BASE}/${id}/logo`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};
