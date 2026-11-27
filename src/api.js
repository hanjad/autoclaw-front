import axios from "axios";
import { clearAuth, getToken } from "./authStorage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://autoclaw-back.test",
});

api.interceptors.request.use((cfg) => {
  const token = getToken();
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// An expired or revoked token comes back as 401: sign the user out and send them to the login page.
// (A wrong password on /api/login is also a 401, and requests can opt out with skipAuthRedirect.)
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || "";
    const isLogin = url.endsWith("/api/login");

    if (
      error.response?.status === 401 &&
      getToken() &&
      !isLogin &&
      !error.config?.skipAuthRedirect
    ) {
      clearAuth();
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  },
);

export default api;
