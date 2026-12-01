import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import useRequireRole from "../../useRequireRole";
import api from "../../api";

export default function AdminDashboard() {
  const user = useRequireRole(["admin"]);
  const [data, setData] = useState({ loaded: false, failed: false, pending: 0, suspended: 0 });

  useEffect(() => {
    if (!user) return;
    let active = true;

    const count = (status) =>
      api
        .get("/api/admin/shops", { params: { status, per_page: 1 } })
        .then((res) => res.data.meta.total);

    Promise.all([count("pending"), count("suspended")])
      .then(([pending, suspended]) => {
        if (active) setData({ loaded: true, failed: false, pending, suspended });
      })
      .catch(() => {
        if (active) setData({ loaded: true, failed: true, pending: 0, suspended: 0 });
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  return (
    <SidebarLayout>
      <div className="max-w-3xl space-y-6">
        <h1 className="text-2xl font-semibold">Welcome, {user.firstname}</h1>

        {!data.loaded && <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>}

        {data.failed && (
          <p className="text-sm text-rose-600">Could not load your dashboard. Please refresh.</p>
        )}

        {data.loaded && !data.failed && (
          <section className="grid gap-4 sm:grid-cols-2">
            <Link
              to="/admin/shops"
              className="rounded-xl border border-gray-200 p-5 hover:border-gray-400 dark:border-gray-700 dark:hover:border-gray-500"
            >
              <p className="text-sm text-gray-600 dark:text-gray-400">Shops waiting for review</p>
              <p className="mt-1 text-3xl font-semibold">{data.pending}</p>
              <p className="mt-2 text-sm text-indigo-600 dark:text-indigo-400">Review shops</p>
            </Link>

            <Link
              to="/admin/shops"
              className="rounded-xl border border-gray-200 p-5 hover:border-gray-400 dark:border-gray-700 dark:hover:border-gray-500"
            >
              <p className="text-sm text-gray-600 dark:text-gray-400">Suspended shops</p>
              <p className="mt-1 text-3xl font-semibold">{data.suspended}</p>
              <p className="mt-2 text-sm text-indigo-600 dark:text-indigo-400">View shops</p>
            </Link>
          </section>
        )}
      </div>
    </SidebarLayout>
  );
}
