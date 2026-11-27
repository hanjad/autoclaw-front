import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "./api";
import { clearAuth } from "./authStorage";

// Revoke the token on the server, forget it here, and go back to the store
export default function useLogout() {
  const navigate = useNavigate();

  return useCallback(async () => {
    try {
      await api.post("/api/logout", null, { skipAuthRedirect: true });
    } catch {
      // the token may already be expired; we sign out locally either way
    }
    clearAuth();
    toast.success("Logged out");
    navigate("/");
  }, [navigate]);
}
