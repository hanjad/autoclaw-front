import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import useCart from "../context/useCart";
import api from "../api";
import useAuthUser from "../useAuthUser";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;

// Where Paystack sends the buyer back to. We ask the server what really happened; we never trust the URL.
const CheckoutComplete = () => {
  const [params] = useSearchParams();
  const reference = params.get("reference") || params.get("trxref");
  const { clearIfUnchanged } = useCart();
  const user = useAuthUser();
  const ownerKey = `${user?.id ?? "anonymous"}:${localStorage.getItem("token") || ""}`;

  const [attempt, setAttempt] = useState(0);
  const key = `${reference}:${attempt}:${ownerKey}`;
  const [result, setResult] = useState({ key: null, order: null, failed: false });

  useEffect(() => {
    if (!reference) return;
    let active = true;

    api
      .post(`/api/orders/${encodeURIComponent(reference)}/verify`)
      .then((res) => {
        if (!active) return;
        const order = res.data.data;
        if (order.status === "paid") {
          try {
            const storageKey = `autoclaw_checkout_cart:${reference}`;
            const snapshot = JSON.parse(sessionStorage.getItem(storageKey) || "null");
            if (Array.isArray(snapshot)) clearIfUnchanged(snapshot);
            sessionStorage.removeItem(storageKey);
          } catch {
            sessionStorage.removeItem(`autoclaw_checkout_cart:${reference}`);
          }
        }
        setResult({ key, order, failed: false });
      })
      .catch(() => {
        if (active) setResult({ key, order: null, failed: true });
      });

    return () => {
      active = false;
    };
  }, [reference, attempt, key, clearIfUnchanged]);

  const loading = reference && result.key !== key;
  const order = result.key === key ? result.order : null;

  return (
    <>
      <Header />

      <main className="mx-auto max-w-2xl px-4 py-10">
        {!reference && (
          <p className="text-gray-700 dark:text-gray-300">
            This page is where you land after paying. Nothing to check here.{" "}
            <Link to="/orders" className="text-indigo-600 underline dark:text-indigo-400">See your orders</Link>
          </p>
        )}

        {loading && <p className="text-gray-600 dark:text-gray-400">Confirming your payment...</p>}

        {reference && !loading && result.failed && (
          <div className="space-y-3">
            <h1 className="text-2xl font-semibold">We couldn't check your payment</h1>
            <p className="text-gray-700 dark:text-gray-300">
              If you were charged, don't worry: it will show in your orders once Paystack confirms it.
            </p>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Check again
            </button>
          </div>
        )}

        {order && order.status === "paid" && (
          <div className="space-y-4">
            <h1 className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">Payment received</h1>
            <p className="text-gray-700 dark:text-gray-300">
              Thank you. Order <span className="font-mono">{order.reference}</span> is confirmed. The sellers can now prepare your items.
            </p>
            <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 text-sm dark:divide-gray-700 dark:border-gray-700">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 p-3">
                  <span>{item.quantity} × {item.product_name}</span>
                  <span>{naira(item.line_total)}</span>
                </li>
              ))}
              <li className="flex justify-between p-3 font-semibold">
                <span>Total</span>
                <span>{naira(order.total)}</span>
              </li>
            </ul>
            <Link to="/orders" className="inline-block text-indigo-600 underline dark:text-indigo-400">View my orders</Link>
          </div>
        )}

        {order && order.status === "needs_refund" && (
          <div className="space-y-3">
            <h1 className="text-2xl font-semibold">Payment received, but an item sold out</h1>
            <p className="text-gray-700 dark:text-gray-300">
              Order <span className="font-mono">{order.reference}</span> couldn't be fulfilled because an item ran out while you were paying.
              We will refund you. Contact support if you don't hear from us soon.
            </p>
          </div>
        )}

        {order && order.status === "pending_payment" && (
          <div className="space-y-3">
            <h1 className="text-2xl font-semibold">We haven't received your payment yet</h1>
            <p className="text-gray-700 dark:text-gray-300">
              Paystack hasn't confirmed it. This can take a minute. If you did pay, press Check again.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Check again
              </button>
              {order.payment_url && (
                <a href={order.payment_url} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-700">
                  Go back to the payment page
                </a>
              )}
            </div>
          </div>
        )}

        {order && order.status === "cancelled" && (
          <div className="space-y-3">
            <h1 className="text-2xl font-semibold">This order was cancelled</h1>
            <p className="text-gray-700 dark:text-gray-300">
              The payment window ended, so the items were released. You can place the order again from your cart.
            </p>
            <Link to="/cart" className="text-indigo-600 underline dark:text-indigo-400">Back to your cart</Link>
          </div>
        )}
      </main>
    </>
  );
};

export default CheckoutComplete;
