import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import SidebarLayout from "../../components/SidebarLayout";
import api from "../../api";

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

const inputCls =
    "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;

const emptyForm = {
  name: "",
  brand: "",
  category: "",
  description: "",
  initial_price: "",
  stock: "",
  image: null,
};

// ISO string from the API -> value for <input type="datetime-local"> (browser's local time)
const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const STATUS_LABEL = {
  active: { text: "On sale", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" },
  scheduled: { text: "Scheduled", cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" },
  expired: { text: "Ended", cls: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
};

const DiscountPanel = ({ product, onClose, onChanged }) => {
  const d = product.discount;
  const [type, setType] = useState(d?.type || "percent");
  const [value, setValue] = useState(d ? String(d.value) : "");
  const [startsAt, setStartsAt] = useState(toLocalInput(d?.starts_at));
  const [endsAt, setEndsAt] = useState(toLocalInput(d?.ends_at));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Live preview of the new price
  const n = Number(value);
  let preview = null;
  if (n > 0) {
    if (type === "percent" && n <= 99) {
      preview = Math.round((product.initial_price * (100 - n)) / 100);
    } else if (type === "fixed" && n < product.initial_price) {
      preview = product.initial_price - n;
    }
  }

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api.put(`/api/products/${product.id}/discount`, {
        type,
        value: n,
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      });
      toast.success("Discount saved");
      onChanged();
    } catch (err) {
      const res = err.response;
      if (res?.status === 422 && res.data?.errors) setErrors(res.data.errors);
      toast.error(res?.data?.message || "Could not save discount");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/api/products/${product.id}/discount`);
      toast.success("Discount removed");
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not remove discount");
    } finally {
      setBusy(false);
    }
  };

  const err = (key) =>
      errors[key] && <p className="mt-1 text-xs text-rose-600">{errors[key][0]}</p>;

  return (
      <form
          onSubmit={save}
          className="mt-3 grid gap-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-900/40 sm:grid-cols-2"
      >
        <div>
          <label className="mb-1 block text-xs font-medium">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
            <option value="percent">Percentage off</option>
            <option value="fixed">Amount off (₦)</option>
          </select>
          {err("type")}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            {type === "percent" ? "Percent (1-99)" : "Amount (₦)"}
          </label>
          <input
              type="number"
              min={1}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
              className={inputCls}
          />
          {err("value")}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Starts (optional)</label>
          <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className={inputCls}
          />
          {err("starts_at")}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Ends (optional)</label>
          <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className={inputCls}
          />
          {err("ends_at")}
        </div>

        <p className="text-xs text-gray-600 dark:text-gray-400 sm:col-span-2">
          {preview !== null
              ? `Customers will pay ${naira(preview)} instead of ${naira(product.initial_price)}.`
              : `Regular price: ${naira(product.initial_price)}. Leave the dates empty to start now and run until you remove it.`}
        </p>

        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            Save discount
          </button>
          {d && (
              <button
                  type="button"
                  onClick={remove}
                  disabled={busy}
                  className="rounded-lg border border-rose-300 px-3 py-1.5 text-sm text-rose-600 disabled:opacity-60 dark:border-rose-800"
              >
                Remove discount
              </button>
          )}
          <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700"
          >
            Close
          </button>
        </div>
      </form>
  );
};

const ManageProducts = () => {
  const navigate = useNavigate();
  const [ok, setOk] = useState(false);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 });
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const [discountId, setDiscountId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loadedStock, setLoadedStock] = useState(""); // stock as it was when editing started
  const editSession = useRef(0); // changes whenever the form is reset or another edit starts
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [fileKey, setFileKey] = useState(0); // resets the file input

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/vendor/products", { params: { page, per_page: 10 } });
      setProducts(res.data.data);
      setMeta(res.data.meta);
    } catch (err) {
      console.error(err);
      toast.error("Could not load products", { id: "load-products" });
    }
  }, [page]);

  useEffect(() => {
    const user = getUser();
    if (!user || !["vendor", "admin"].includes(user.role)) {
      navigate("/login");
      return;
    }
    setOk(true);
  }, [navigate]);

  useEffect(() => {
    if (ok) load();
  }, [ok, load]);

  useEffect(() => {
    if (!ok) return;
    api
        .get("/api/products/categories")
        .then((res) => setCategories(res.data.categories))
        .catch(() => {});
  }, [ok]);

  const onChange = (e) => {
    const { name, value, files } = e.target;
    setForm((f) => ({ ...f, [name]: files ? files[0] || null : value }));
  };

  const reset = () => {
    editSession.current += 1;
    setForm(emptyForm);
    setEditingId(null);
    setErrors({});
    setFileKey((k) => k + 1);
  };

  const startEdit = (p) => {
    editSession.current += 1;
    setEditingId(p.id);
    setLoadedStock(String(p.stock));
    setErrors({});
    setForm({
      name: p.name,
      brand: p.brand,
      category: p.category,
      description: p.desc,
      initial_price: String(p.initial_price),
      stock: String(p.stock),
      image: null,
    });
    setFileKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const session = editSession.current;

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (value !== null && value !== "") data.append(key, value);
    });

    try {
      if (editingId) {
        // Only send stock if the vendor changed it, with the value they started from
        if (Number(form.stock) === Number(loadedStock)) data.delete("stock");
        else data.append("expected_stock", loadedStock);
        // PHP can't read multipart PUT, so spoof the method
        data.append("_method", "PUT");
        await api.post(`/api/products/${editingId}`, data);
        toast.success("Product updated");
      } else {
        await api.post("/api/products", data);
        toast.success("Product created");
      }
      // Don't wipe a different edit the vendor opened while this one was saving
      if (session === editSession.current) reset();
      load();
    } catch (err) {
      const res = err.response;
      const sameSession = session === editSession.current;
      if (sameSession && res?.status === 422 && res.data?.errors) setErrors(res.data.errors);
      if (res?.status === 409 && res.data?.current_stock !== undefined) {
        if (sameSession) {
          const current = String(res.data.current_stock);
          setLoadedStock(current);
          setForm((f) => ({ ...f, stock: current }));
        }
        load();
      }
      toast.error(res?.data?.message || "Could not save product");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await api.delete(`/api/products/${p.id}`);
      toast.success("Product deleted");
      if (editingId === p.id) reset();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete product");
    }
  };

  if (!ok) return null;

  const field = (name, label, props = {}) => (
      <div>
        <label htmlFor={name} className="mb-1 block text-sm font-medium">
          {label}
        </label>
        <input
            id={name}
            name={name}
            value={form[name]}
            onChange={onChange}
            className={inputCls}
            {...props}
        />
        {errors[name] && <p className="mt-1 text-xs text-rose-600">{errors[name][0]}</p>}
      </div>
  );

  return (
      <SidebarLayout>
        <div className="max-w-4xl space-y-10">
          <section className="space-y-4">
            <h1 className="text-2xl font-semibold">
              {editingId ? "Edit product" : "Add a product"}
            </h1>

            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">{field("name", "Name", { required: true })}</div>
              {field("brand", "Brand", { required: true })}
              <div>
                {field("category", "Category", { required: true, list: "category-list" })}
                <datalist id="category-list">
                  {categories.map((c) => (
                      <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              {field("initial_price", "Price (₦)", { type: "number", min: 0, required: true })}
              {field("stock", "Stock", { type: "number", min: 0, required: true })}

              <div className="sm:col-span-2">
                <label htmlFor="image" className="mb-1 block text-sm font-medium">
                  Image {editingId && "(leave empty to keep current)"}
                </label>
                <input
                    key={fileKey}
                    id="image"
                    name="image"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={onChange}
                    className="block w-full text-sm"
                />
                {errors.image && <p className="mt-1 text-xs text-rose-600">{errors.image[0]}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="description" className="mb-1 block text-sm font-medium">
                  Description
                </label>
                <textarea
                    id="description"
                    name="description"
                    rows={3}
                    value={form.description}
                    onChange={onChange}
                    required
                    className={inputCls}
                />
                {errors.description && (
                    <p className="mt-1 text-xs text-rose-600">{errors.description[0]}</p>
                )}
              </div>

              <div className="flex gap-3 sm:col-span-2">
                <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {busy ? "Saving..." : editingId ? "Save changes" : "Add product"}
                </button>
                {editingId && (
                    <button
                        type="button"
                        onClick={reset}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-700"
                    >
                      Cancel
                    </button>
                )}
              </div>
            </form>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Your products</h2>

            {products.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No products yet.</p>
            ) : (
                <ul className="divide-y divide-gray-200 rounded-2xl border border-gray-300 dark:divide-gray-700 dark:border-gray-700">
                  {products.map((p) => {
                    const status = p.discount && STATUS_LABEL[p.discount.status];

                    return (
                        <li key={p.id} className="p-3 text-sm">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                            <div className="min-w-0">
                              <p className="line-clamp-2 font-medium">{p.name}</p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-gray-500 dark:text-gray-400">
                                <span>{p.brand}</span>
                                <span>{p.stock} in stock</span>
                                <span>
                            {naira(p.selling_price)}
                                  {p.discount_percent > 0 && (
                                      <>
                                        {" "}
                                        <del>{naira(p.initial_price)}</del>
                                      </>
                                  )}
                          </span>
                                {status && (
                                    <span className={`rounded-full px-2 py-0.5 font-medium ${status.cls}`}>
                              {status.text}
                                      {p.discount.status === "active" && p.discount_percent > 0 && ` -${p.discount_percent}%`}
                            </span>
                                )}
                              </p>
                            </div>

                            <div className="flex shrink-0 gap-4">
                              <button onClick={() => startEdit(p)} className="text-indigo-600 hover:underline">
                                Edit
                              </button>
                              <button
                                  onClick={() => setDiscountId(discountId === p.id ? null : p.id)}
                                  className="text-indigo-600 hover:underline"
                              >
                                Discount
                              </button>
                              <button onClick={() => remove(p)} className="text-rose-600 hover:underline">
                                Delete
                              </button>
                            </div>
                          </div>

                          {discountId === p.id && (
                              <DiscountPanel
                                  key={`${p.id}-${p.discount?.status}-${p.discount?.value}`}
                                  product={p}
                                  onClose={() => setDiscountId(null)}
                                  onChanged={() => {
                                    setDiscountId(null);
                                    load();
                                  }}
                              />
                          )}
                        </li>
                    );
                  })}
                </ul>
            )}

            {meta.last_page > 1 && (
                <div className="flex items-center gap-4 text-sm">
                  <button
                      onClick={() => setPage((n) => n - 1)}
                      disabled={meta.current_page <= 1}
                      className="rounded-lg border border-gray-300 px-3 py-1 disabled:opacity-40 dark:border-gray-700"
                  >
                    Previous
                  </button>
                  <span>
                Page {meta.current_page} of {meta.last_page}
              </span>
                  <button
                      onClick={() => setPage((n) => n + 1)}
                      disabled={meta.current_page >= meta.last_page}
                      className="rounded-lg border border-gray-300 px-3 py-1 disabled:opacity-40 dark:border-gray-700"
                  >
                    Next
                  </button>
                </div>
            )}
          </section>
        </div>
      </SidebarLayout>
  );
};

export default ManageProducts;