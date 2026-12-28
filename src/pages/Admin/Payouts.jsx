import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import SidebarLayout from "../../components/SidebarLayout";
import useRequireRole from "../../useRequireRole";
import api from "../../api";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;
const day = (iso) =>
  new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
const card = "rounded-lg border border-gray-200 bg-white p-4 text-left dark:border-gray-700 dark:bg-gray-800";

// What one shop is owed: transfer it first, then record the reference here
const Due = ({ due, onDone }) => {
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!window.confirm(`Record ${naira(due.amount)} as paid to ${due.shop}? You must have sent it already.`)) return;
    setBusy(true);
    try {
      await api.post("/api/admin/payouts", {
        shop_id: due.shop_id,
        item_ids: due.items.map((item) => item.id),
        amount: due.amount,
        reference: reference.trim(),
      });
      toast.success("Payout recorded");
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not record the payout");
      if (err.response?.status === 409) onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className={card}>
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-semibold">
          {due.shop}
          {due.status !== "approved" && <span className="ml-2 text-sm text-rose-500">({due.status})</span>}
        </p>
        <p className="text-lg font-bold">{naira(due.amount)}</p>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        {due.account_number
          ? `${due.bank_name}, ${due.account_number}, ${due.account_name}`
          : "No readable bank details"}
      </p>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Sales {naira(due.gross)}, commission {naira(due.commission)}
      </p>

      <ul className="mt-3 space-y-1 text-sm">
        {due.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span className="min-w-0 break-all">
              {item.quantity} × {item.product_name} ({item.order_reference})
              {item.test && <strong className="ml-1 text-rose-500">TEST, don’t pay</strong>}
            </span>
            <span>{naira(item.line_total)}</span>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          required
          maxLength={100}
          aria-label="Transfer reference"
          placeholder="Transfer reference"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm dark:border-gray-700"
        />
        <button
          type="submit"
          disabled={busy || !reference.trim() || !due.account_number}
          className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          Mark as paid
        </button>
      </form>
    </li>
  );
};

const AdminPayouts = () => {
  const user = useRequireRole(["admin"]);
  const [result, setResult] = useState(null); // { due, history } or { error: true }
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!user) return;
    let stale = false;
    api
      .get("/api/admin/payouts")
      .then((res) => {
        if (!stale) setResult({ due: res.data.data, history: res.data.history });
      })
      .catch(() => {
        if (!stale) setResult({ error: true });
      });
    return () => {
      stale = true;
    };
  }, [user, attempt]);

  if (!user) return null;

  return (
    <SidebarLayout title="Payouts">
      {!result ? (
        <p>Loading payouts…</p>
      ) : result.error ? (
        <p>
          Could not load payouts. <button type="button" onClick={reload} className="underline">Try again</button>
        </p>
      ) : (
        <>
          {result.due.length === 0 ? (
            <p>No payouts are due.</p>
          ) : (
            <ul className="space-y-4">
              {result.due.map((due) => (
                <Due key={`${due.shop_id}-${due.items.length}`} due={due} onDone={reload} />
              ))}
            </ul>
          )}

          {result.history.length > 0 && (
            <section className="mt-8 text-left">
              <h2 className="mb-3 text-lg font-semibold">Recent payouts</h2>
              <ul className="space-y-2 text-sm">
                {result.history.map((payout) => (
                  <li key={payout.id} className={card}>
                    {naira(payout.amount)} to {payout.shop} on {day(payout.created_at)}, reference {payout.reference}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </SidebarLayout>
  );
};

export default AdminPayouts;
