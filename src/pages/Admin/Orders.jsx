import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import SidebarLayout from "../../components/SidebarLayout";
import useRequireRole from "../../useRequireRole";
import api from "../../api";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;
const day = (iso) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

const STATUS = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  cancelled: "Cancelled",
  needs_refund: "Needs refund",
};

const inputCls =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800";
const buttonCls =
  "rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50";

// One refund still owed: paste the Paystack reference after refunding there
const Due = ({ order, due, onDone }) => {
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!window.confirm(`Record ${naira(due.amount)} as refunded? You must have refunded it in Paystack already.`)) return;
    setBusy(true);
    try {
      await api.post(`/api/admin/orders/${order.id}/refunds`, { key: due.key, reference: reference.trim() });
      toast.success("Refund recorded");
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not record the refund");
      if (err.response?.status === 409) onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 flex flex-wrap items-center gap-2">
      <p className="w-full text-sm">
        <span className="font-semibold">{naira(due.amount)}</span>: {due.reason}
      </p>
      <input
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        required
        maxLength={100}
        aria-label="Paystack refund reference"
        placeholder="Paystack refund reference"
        className={`${inputCls} min-w-0 flex-1`}
      />
      <button type="submit" disabled={busy || !reference.trim()} className={buttonCls}>
        Mark as refunded
      </button>
    </form>
  );
};

const AdminOrders = () => {
  const user = useRequireRole(["admin"]);
  const [tab, setTab] = useState("refunds"); // "refunds" | "all"
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null); // { key, orders, lastPage, error }
  const [attempt, setAttempt] = useState(0);

  const key = JSON.stringify([tab, query, status, page, attempt]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!user) return;
    let stale = false;
    const request =
      tab === "refunds"
        ? api.get("/api/admin/refunds")
        : api.get("/api/admin/orders", { params: { search: query, status, page } });

    request
      .then((res) => {
        if (!stale) setResult({ key, orders: res.data.data, lastPage: res.data.meta?.last_page ?? 1 });
      })
      .catch(() => {
        if (!stale) setResult({ key, orders: [], lastPage: 1, error: true });
      });
    return () => {
      stale = true;
    };
  }, [user, key, tab, query, status, page]);

  if (!user) return null;
  const loading = result?.key !== key;

  const delivered = async (item) => {
    if (!window.confirm(`Mark ${item.product_name} as delivered?`)) return;
    try {
      await api.post(`/api/admin/order-items/${item.id}/delivered`);
      toast.success("Marked as delivered");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update the item");
    }
    reload();
  };

  return (
    <SidebarLayout title="Orders">
      <div className="mb-4 flex gap-2">
        {[["refunds", "Refunds due"], ["all", "All orders"]].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === value ? "bg-indigo-600 text-white" : "border border-gray-300 dark:border-gray-700"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "all" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuery(search.trim());
          }}
          className="mb-4 flex flex-wrap gap-2"
        >
          <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Order reference" placeholder="Order reference" className={`${inputCls} min-w-0 flex-1`} />
          <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} aria-label="Status" className={inputCls}>
            <option value="">All statuses</option>
            {Object.entries(STATUS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button type="submit" className={buttonCls}>Search</button>
        </form>
      )}

      {loading ? (
        <p>Loading orders…</p>
      ) : result.error ? (
        <p>
          Could not load orders. <button type="button" onClick={reload} className="underline">Try again</button>
        </p>
      ) : result.orders.length === 0 ? (
        <p>{tab === "refunds" ? "No refunds are due." : "No orders found."}</p>
      ) : (
        <ul className="space-y-4">
          {result.orders.map((order) => (
            <li key={order.id} className="[overflow-wrap:anywhere] rounded-lg border border-gray-200 bg-white p-4 text-left dark:border-gray-700 dark:bg-gray-800">
              <div className="flex flex-wrap justify-between gap-2">
                <p className="break-all font-semibold">{order.reference}</p>
                <p className="text-sm">
                  {STATUS[order.status]}
                  {order.paystack_mode === "test" && " (test)"}
                </p>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {day(order.created_at)}, {naira(order.total)}. {order.buyer.name}, {order.buyer.email}, {order.buyer.phone}
              </p>

              <ul className="mt-3 space-y-1 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex flex-wrap justify-between gap-2">
                    <span>
                      {item.quantity} × {item.product_name}
                      {item.shop && ` from ${item.shop}`}
                    </span>
                    <span>
                      {order.status === "paid" && item.fulfillment_status}
                      {item.fulfillment_status === "shipped" && (
                        <button type="button" onClick={() => delivered(item)} className="ml-2 font-semibold text-indigo-600 underline dark:text-indigo-400">
                          Mark delivered
                        </button>
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              {order.refunds_due.map((due) => (
                <Due key={due.key} order={order} due={due} onDone={reload} />
              ))}
              {order.refunds.map((refund) => (
                <p key={refund.due_key} className="mt-2 text-sm text-emerald-600 dark:text-emerald-400">
                  Refunded {naira(refund.amount)} on {day(refund.created_at)}, reference {refund.paystack_reference}
                </p>
              ))}
            </li>
          ))}
        </ul>
      )}

      {tab === "all" && !loading && result.lastPage > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="underline disabled:opacity-50">Previous</button>
          <span>Page {page} of {result.lastPage}</span>
          <button type="button" disabled={page >= result.lastPage} onClick={() => setPage(page + 1)} className="underline disabled:opacity-50">Next</button>
        </div>
      )}
    </SidebarLayout>
  );
};

export default AdminOrders;
