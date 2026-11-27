import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useAuthUser from "./useAuthUser";

// For pages that need a signed-in user with one of these roles.
// Returns the user, or null (and sends the visitor to /login). The server still enforces roles on every request.
export default function useRequireRole(roles) {
  const navigate = useNavigate();
  const user = useAuthUser();
  const allowed = Boolean(user && roles.includes(user.role));

  useEffect(() => {
    if (!allowed) navigate("/login");
  }, [allowed, navigate]);

  return allowed ? user : null;
}
