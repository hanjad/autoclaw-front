import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import Header from "../components/Header";
import useRequireRole from "../useRequireRole";
import api from "../api";
import { getToken } from "../authStorage";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;

const STATUS = {
  pending_payment: ["Awaiting payment", "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"],
  paid: ["Paid", "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"],
  cancelled: ["Cancelled", "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"],
  needs_refund: ["Refund due", "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"],
};

const ITEM_STATE = {
  pending: "Waiting for the seller to ship",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled, refund due",
};

const when = (iso) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

const Orders = () => {
  const user = useRequireRole(["user", "vendor", "admin"]);
  const ownerKey = `${user?.id ?? "anonymous"}:${getToken() || ""}`;
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ page: null, orders: [], meta: { last_page: 1 }, failed: false });

  useEffect(() => {
    if (!user) return;
    let active = true;

    api
      .get("/api/orders", { params: { page } })
      .then((res) => {
        if (active) setResult({ page, ownerKey, orders: res.data.data, meta: res.data.meta, failed: false });
      })
      .catch(() => {
        if (active) setResult((current) => ({ ...current, page, ownerKey, orders: [], failed: true }));
      });

    return () => {
      active = false;
    };
  }, [user, page, ownerKey, attempt]);

  const [busyId, setBusyId] = useState(null);

  const received = async (order, item) => {
    if (!window.confirm(`Confirm that you received ${item.product_name}?`)) return;
    setBusyId(item.id);
    try {
      const res = await api.post(`/api/orders/${order.reference}/items/${item.id}/received`);
      setResult((r) => ({ ...r, orders: r.orders.map((o) => (o.id === order.id ? res.data.data : o)) }));
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update the order");
      if (err.response?.status === 409) setAttempt((n) => n + 1);
    } finally {
      setBusyId(null);
    }
  };

  if (!user) return null;

  const loading = result.page !== page || result.ownerKey !== ownerKey;

  return (
    <>
      <Header />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">My orders</h1>

        {loading && <p className="mt-6 text-sm text-gray-500 dark:text-gray-400">Loading...</p>}
        {!loading && result.failed && (
          <div className="mt-6 flex items-center gap-3 text-sm">
            <p className="text-rose-600">Could not load your orders.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="text-indigo-600 underline">Try again</button>
          </div>
        )}

        {!loading && !result.failed && result.orders.length === 0 && (
          <p className="mt-6 text-gray-700 dark:text-gray-300">
            You haven't ordered anything yet.{" "}
            <Link to="/products" className="text-indigo-600 underline dark:text-indigo-400">Browse products</Link>
          </p>
        )}

        {!loading && <ul className="mt-6 space-y-4">
          {result.orders.map((order) => {
            const [label, cls] = STATUS[order.status] ?? STATUS.cancelled;

            return (
              <li key={order.id} className="rounded-xl border border-gray-200 p-4 text-sm dark:border-gray-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-gray-500 dark:text-gray-400">{order.reference}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{when(order.created_at)}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{label}</span>
                </div>

                <ul className="mt-3 space-y-1">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      <div className="flex justify-between gap-3">
                        <span className="min-w-0 truncate">
                          {item.quantity} × {item.product_name}
                          {item.shop && <span className="text-gray-500 dark:text-gray-400"> from {item.shop}</span>}
                        </span>
                        <span className="flex-none">{naira(item.line_total)}</span>
                      </div>
                      {order.status === "paid" && (
                        <div className="mt-1 flex items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
                          <span>
                            {ITEM_STATE[item.fulfillment_status]}
                            {item.cancel_reason && `: ${item.cancel_reason}`}
                          </span>
                          {item.fulfillment_status === "shipped" && (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => received(order, item)}
                              className="font-semibold text-indigo-600 underline disabled:opacity-50 dark:text-indigo-400"
                            >
                              I received this
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-700">
                  <span className="font-semibold">Total {naira(order.total)}</span>
                  {order.status === "pending_payment" && order.payment_url && (
                    <a
                      href={order.payment_url}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      Complete payment
                    </a>
                  )}
                </div>

                {order.status === "needs_refund" && (
                  <p className="mt-2 text-xs text-rose-600">
                    An item sold out while you were paying, so we owe you a refund. Contact support if you haven't heard from us.
                  </p>
                )}
              </li>
            );
          })}
        </ul>}

        {!loading && result.meta.last_page > 1 && (
          <div className="mt-6 flex items-center gap-4 text-sm">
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
      </main>
    </>
  );
};

export default Orders;
