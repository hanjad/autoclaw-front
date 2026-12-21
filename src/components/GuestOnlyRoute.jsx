import { Navigate, Outlet } from "react-router-dom";
import { getToken } from "../authStorage";
import useAuthUser from "../useAuthUser";

export default function GuestOnlyRoute() {
  const user = useAuthUser();

  if (!getToken()) return <Outlet />;

  const destination = user?.role === "admin"
    ? "/admin/dashboard"
    : user?.role === "vendor"
      ? "/vendor/dashboard"
      : "/";

  return <Navigate to={destination} replace />;
}
