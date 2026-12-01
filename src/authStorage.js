// Where the login token and user live. Other files call these instead of touching localStorage directly.
const EVENT = "auth-change";

const notify = () => window.dispatchEvent(new Event(EVENT));

export const getToken = () => localStorage.getItem("token");

export const getRawUser = () => localStorage.getItem("user");

export const setAuth = (token, user) => {
  try {
    if (!token || !user) throw new Error("Missing auth data");
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
  } catch {
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    } catch {
      /* ignore */
    }
    notify();
    return false;
  }
  notify();
  return true;
};

export const clearAuth = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  notify();
};

// For useSyncExternalStore: fires on changes in this tab and in other tabs
export const subscribeAuth = (callback) => {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
};
