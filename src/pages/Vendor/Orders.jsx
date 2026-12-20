import { useEffect, useState } from "react";
import SidebarLayout from "../../components/SidebarLayout";
import useRequireRole from "../../useRequireRole";
import api from "../../api";
import { getToken } from "../../authStorage";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;

const when = (iso) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

// Paid orders for this seller's shop, with where each item has to go
const VendorOrders = () => {
  const user = useRequireRole(["vendor"]);
  const ownerKey = `${user?.id ?? "anonymous"}:${getToken() || ""}`;
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ page: null, items: [], meta: { last_page: 1 }, failed: false });

  useEffect(() => {
    if (!user) return;
    let active = true;

    api
      .get("/api/vendor/orders", { params: { page } })
      .then((res) => {
        if (active) setResult({ page, ownerKey, items: res.data.data, meta: res.data.meta, failed: false });
      })
      .catch(() => {
        if (active) setResult((current) => ({ ...current, page, ownerKey, items: [], failed: true }));
      });

    return () => {
      active = false;
    };
  }, [user, page, ownerKey, attempt]);

  if (!user) return null;

  const loading = result.page !== page || result.ownerKey !== ownerKey;

  return (
    <SidebarLayout>
      <div className="max-w-3xl space-y-6">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Only paid orders appear here. Send each item to the address shown.
        </p>

        {loading && <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>}
        {!loading && result.failed && (
          <div className="flex items-center gap-3 text-sm">
            <p className="text-rose-600">Could not load your orders.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="text-indigo-600 underline">Try again</button>
          </div>
        )}
        {!loading && !result.failed && result.items.length === 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400">No paid orders yet.</p>
        )}

        {!loading && <ul className="space-y-4">
          {result.items.map((item) => (
            <li key={item.id} className="rounded-xl border border-gray-200 p-4 text-sm dark:border-gray-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {item.quantity} × {item.product_name}
                  {item.brand && <span className="text-gray-500 dark:text-gray-400"> ({item.brand})</span>}
                </p>
                <p className="font-semibold">{naira(item.line_total)}</p>
              </div>
              <p className="mt-1 font-mono text-xs text-gray-500 dark:text-gray-400">
                {item.order_reference} · paid {when(item.paid_at)}
              </p>

              <div className="mt-3 rounded-lg bg-gray-50 p-3 text-xs dark:bg-gray-900/40">
                <p className="font-medium">Send to</p>
                <p>{item.buyer.name}, {item.buyer.phone}</p>
                <p>{item.buyer.address}, {item.buyer.city}, {item.buyer.state}</p>
                {item.notes && <p className="mt-1 text-gray-600 dark:text-gray-400">Note: {item.notes}</p>}
              </div>
            </li>
          ))}
        </ul>}

        {!loading && result.meta.last_page > 1 && (
          <div className="flex items-center gap-4 text-sm">
            <button
              type="button"
              onClick={() => setPage((n) => n - 1)}
              disabled={page <= 1}
              className="rounded-lg border border-gray-300 px-3 py-1 disabled:opacity-40 dark:border-gray-700"
            >
              Previous
            </button>
            <span>Page {page} of {result.meta.last_page}</span>
            <button
              type="button"
              onClick={() => setPage((n) => n + 1)}
              disabled={page >= result.meta.last_page}
              className="rounded-lg border border-gray-300 px-3 py-1 disabled:opacity-40 dark:border-gray-700"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
};

export default VendorOrders;
