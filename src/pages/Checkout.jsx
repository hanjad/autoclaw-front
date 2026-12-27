import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import useAuthUser from "../useAuthUser";
import useCart from "../context/useCart";
import api from "../api";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;

const inputCls =
  "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";

const Field = ({ label, id, error, children }) => (
  <div>
    <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
    {children}
    {error && <p className="mt-1 text-xs text-rose-600">{error[0]}</p>}
  </div>
);

const Checkout = () => {
  const user = useAuthUser();
  const { items, subtotal } = useCart();

  const makeForm = (currentUser) => ({
    shipping_name: currentUser ? [currentUser.firstname, currentUser.surname].filter(Boolean).join(" ") : "",
    shipping_phone: currentUser?.phone ?? "",
    shipping_address: "",
    shipping_city: "",
    shipping_state: "",
    notes: "",
  });
  const ownerKey = user ? `${user.id}:${localStorage.getItem("token") || ""}` : "";
  const [draft, setDraft] = useState(() => ({ ownerKey, fields: makeForm(user) }));
  const [feedback, setFeedback] = useState(() => ({ ownerKey, errors: {}, problem: "" }));
  const [pending, setPending] = useState(() => ({ ownerKey, busy: false }));
  const submissionId = useRef(0);
  const requestInFlight = useRef(null);
  useEffect(() => () => {
    submissionId.current += 1;
    requestInFlight.current = null;
  }, []);
  useEffect(() => {
    const onPageShow = (event) => {
      if (!event.persisted || requestInFlight.current !== null) return;
      setPending((current) => current.ownerKey === ownerKey ? { ...current, busy: false } : current);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [ownerKey]);
  const form = draft.ownerKey === ownerKey ? draft.fields : makeForm(user);
  const errors = feedback.ownerKey === ownerKey ? feedback.errors : {};
  const problem = feedback.ownerKey === ownerKey ? feedback.problem : "";
  const busy = pending.ownerKey === ownerKey && pending.busy;

  const onChange = (e) => {
    const { name, value } = e.target;
    setDraft({ ownerKey, fields: { ...form, [name]: value } });
    setFeedback((current) => current.ownerKey === ownerKey
      ? { ...current, errors: Object.fromEntries(Object.entries(current.errors).filter(([field]) => field !== name)), problem: "" }
      : current);
  };

  const submit = async (e) => {
    e.preventDefault();
    const requestId = ++submissionId.current;
    requestInFlight.current = requestId;
    setPending((current) => ({ ...current, ownerKey, requestId, busy: true }));
    setFeedback((current) => ({ ...current, ownerKey, requestId, errors: {}, problem: "" }));
    const submittedOwner = ownerKey;
    const checkoutItems = items;

    const updatePending = (update) => setPending((current) => {
      if (submissionId.current !== requestId || current.ownerKey !== submittedOwner || current.requestId !== requestId) return current;
      return { ...current, ...update };
    });
    const updateFeedback = (update) => setFeedback((current) => {
      if (submissionId.current !== requestId || current.ownerKey !== submittedOwner || current.requestId !== requestId) return current;
      return { ...current, ...update };
    });

    try {
      const res = await api.post("/api/checkout", {
        ...form,

        items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
      });
      if (requestInFlight.current === requestId) requestInFlight.current = null;
      if (submissionId.current !== requestId) return;
      updatePending({ busy: false });
      if (submittedOwner !== `${JSON.parse(localStorage.getItem("user") || "null")?.id}:${localStorage.getItem("token") || ""}`) {
        updatePending({ busy: false });
        return;
      }
      const reference = res.data.data?.reference ?? res.data.reference;
      if (reference) {
        try {
          sessionStorage.setItem(`autoclaw_checkout_cart:${reference}`, JSON.stringify(checkoutItems));
        } catch {
          // Cart cleanup is optional; continue to the returned payment URL.
        }
      }
      // Paystack's own page takes the card details; we never see them
      window.location.assign(res.data.authorization_url);
    } catch (err) {
      if (requestInFlight.current === requestId) requestInFlight.current = null;
      const data = err.response?.data;
      if (err.response?.status === 422 && data?.errors) {
        updateFeedback({ errors: data.errors, problem: data.errors.items?.[0] ?? "Please check the form." });
      } else {
        updateFeedback({ errors: {}, problem: data?.message || "Something went wrong. Please try again." });
      }
      updatePending({ busy: false });
    }
  };

  return (
    <>
      <Header />

      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Checkout</h1>

        {!user && (
          <p className="mt-6 text-gray-700 dark:text-gray-300">
            Please{" "}
            <Link to="/login" className="text-indigo-600 underline dark:text-indigo-400">
              log in
            </Link>{" "}
            to check out.
          </p>
        )}

        {user && items.length === 0 && (
          <div className="mt-6 space-y-3">
            <p className="text-gray-700 dark:text-gray-300">Your cart is empty.</p>
            <Link to="/products" className="text-indigo-600 underline dark:text-indigo-400">
              Browse products
            </Link>
          </div>
        )}

        {user && items.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <form onSubmit={submit} className="space-y-4">
              <h2 className="text-lg font-semibold">Delivery details</h2>

              <Field label="Full name" id="shipping_name" error={errors.shipping_name}>
                <input id="shipping_name" name="shipping_name" value={form.shipping_name} onChange={onChange} required className={inputCls} />
              </Field>
              <Field label="Phone" id="shipping_phone" error={errors.shipping_phone}>
                <input id="shipping_phone" name="shipping_phone" value={form.shipping_phone} onChange={onChange} required inputMode="tel" className={inputCls} />
              </Field>
              <Field label="Address" id="shipping_address" error={errors.shipping_address}>
                <input id="shipping_address" name="shipping_address" value={form.shipping_address} onChange={onChange} required className={inputCls} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="City" id="shipping_city" error={errors.shipping_city}>
                  <input id="shipping_city" name="shipping_city" value={form.shipping_city} onChange={onChange} required className={inputCls} />
                </Field>
                <Field label="State" id="shipping_state" error={errors.shipping_state}>
                  <input id="shipping_state" name="shipping_state" value={form.shipping_state} onChange={onChange} required className={inputCls} />
                </Field>
              </div>
              <Field label="Note for the seller (optional)" id="notes" error={errors.notes}>
                <textarea id="notes" name="notes" rows={2} value={form.notes} onChange={onChange} className={inputCls} />
              </Field>

              {problem && (
                <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                  {problem}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {busy ? "Starting payment..." : `Pay ${naira(subtotal)} with Paystack`}
              </button>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                You pay on Paystack's secure page; we never see your card details. Your items are held for 30 minutes while you pay.
              </p>
            </form>

            <aside className="h-fit space-y-3 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
              <h2 className="text-lg font-semibold">Your order</h2>
              <ul className="space-y-2 text-sm">
                {items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate">
                      {item.quantity} × {item.name}
                    </span>
                    <span className="flex-none">{naira(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-semibold dark:border-gray-700">
                <span>Total</span>
                <span>{naira(subtotal)}</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Final prices are confirmed by the server when you pay.
              </p>
            </aside>
          </div>
        )}
      </main>
    </>
  );
};

export default Checkout;
