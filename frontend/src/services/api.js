import axios from "axios";
import { getToken, clearAll } from "../utils/storage";
import { API_URL } from "../utils/constants";

const api = axios.create({
  baseURL: API_URL,
  // We use Bearer token auth (Authorization header), not cookie auth.
  // Leaving credentials off avoids CORS failures with wildcard origins.
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error("API Error:", err.response?.data || err.message);
    const status = err.response?.status;

    if (status === 401) {
      clearAll();

      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    if (status === 502) {
      return Promise.reject({
        ...err,
        message: "Backend is unavailable. Ensure backend is running on port 5000.",
        response: err.response,
        status,
        data: err.response?.data,
      });
    }

    // Keep Axios error shape for callers that read err.response.data.message,
    // while also exposing a normalized top-level message for simpler usage.
    const responseData = err.response?.data;
    const responseMessage =
      typeof responseData === "string"
        ? responseData
        : responseData?.message;

    return Promise.reject({
      ...err,
      message: responseMessage || err.message || "Request failed",
      response: err.response,
      status,
      data: err.response?.data,
    });
  }
);

export default api;
