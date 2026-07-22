import api from "./api";

export const getMyProfile = () => api.get("/users/profile");

export const updateMyProfile = (data) => api.patch("/users/profile", data);

export const updateMyLocation = ({ lat, lng }) =>
  api.patch("/users/location", { lat, lng });
