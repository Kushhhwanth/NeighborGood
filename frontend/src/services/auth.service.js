import api from "./api";

export const registerUser = (data) =>
  api.post("/auth/register", data);

export const loginUser = (data) =>
  api.post("/auth/login", data);

export const requestLoginOtp = (data) =>
  api.post("/auth/login/request-otp", data);

export const verifyLoginOtp = (data) =>
  api.post("/auth/login/verify-otp", data);

export const requestPasswordResetCode = (data) =>
  api.post("/auth/forgot-password", data);

export const changePasswordWithOld = (data) =>
  api.post("/auth/change-password-with-old", data);

export const resetPasswordWithCode = (data) =>
  api.post("/auth/reset-password-with-code", data);

export const getProfile = () =>
  api.get("/users/profile"); // or "/users/profile" depending on backend
