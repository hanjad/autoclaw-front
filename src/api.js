import axios from "axios";
import { clearAuth, getToken } from "./authStorage";

if (!import.meta.env.VITE_API_URL) {
  // Vite bakes this value in when the site is built. Without it, API calls go to this website itself.
  console.error(
    "VITE_API_URL is not set. Add it in your hosting settings and redeploy, or API calls will not reach your server.",
  );
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
});

api.interceptors.request.use((cfg) => {
  const token = getToken();
  cfg.authTokenAtRequest = token;
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// An expired or revoked token comes back as 401: sign the user out and send them to the login page.
// (A wrong password on /api/login is also a 401, and requests can opt out with skipAuthRedirect.)
api.interceptors.response.use(
  (res) => {
    // The API only ever answers with JSON (documents come back as files). If a web page comes back instead,
    // the request reached the wrong place (for example VITE_API_URL is missing), so fail clearly
    // instead of letting pages read fields from an HTML string.
    const type = String(res.headers?.["content-type"] || "");
    if (res.config?.responseType !== "blob" && !type.includes("application/json")) {
      return Promise.reject(
        new Error("The server did not answer with data. Check that VITE_API_URL points to your API."),
      );
    }
    return res;
  },
  (error) => {
    const url = error.config?.url || "";
    const isLogin = url.endsWith("/api/login");

    if (
      error.response?.status === 401 &&
      error.config?.authTokenAtRequest &&
      getToken() === error.config.authTokenAtRequest &&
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
