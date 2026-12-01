import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import SidebarLayout from "../../components/SidebarLayout";
import useRequireRole from "../../useRequireRole";
import api from "../../api";

const inputCls =
  "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60";

const ID_TYPES = [
  { value: "nin", label: "NIN slip or card" },
  { value: "passport", label: "International passport" },
  { value: "drivers_license", label: "Driver's licence" },
  { value: "voters_card", label: "Voter's card" },
];

const BANNER = {
  unsubmitted: ["amber", "Not verified yet", "Submit your documents below so buyers can trust your shop."],
  pending: ["blue", "Under review", "We're checking your documents. You'll see the result here."],
  approved: ["green", "Verified", "Buyers see a Verified badge on your products."],
  rejected: ["red", "Verification was declined", null],
  suspended: ["red", "Shop suspended", null],
};

const TONES = {
  amber: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100",
  blue: "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-100",
  green: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-100",
  red: "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-100",
};

// A labelled input with its validation message
const Field = ({ label, error, hint, children }) => (
  <div>
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
    </label>
    {hint && !error && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
    {error && <p className="mt-1 text-xs text-rose-600">{error[0]}</p>}
  </div>
);

const saveError = (err, setErrors, fallback) => {
  const res = err.response;
  if (res?.status === 422 && res.data?.errors) setErrors(res.data.errors);
  toast.error(res?.data?.message || fallback);
};

// ---------------------------------------------------------------- shop details
function ShopDetailsForm({ shop, onSaved }) {
  const locked = Boolean(shop) && ["pending", "approved", "suspended"].includes(shop.verification_status);

  const [form, setForm] = useState({
    name: shop?.name ?? "",
    phone: shop?.phone ?? "",
    address: shop?.address ?? "",
    city: shop?.city ?? "",
    state: shop?.state ?? "",
    description: shop?.description ?? "",
    logo: null,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const onChange = (e) => {
    const { name, value, files } = e.target;
    setForm((f) => ({ ...f, [name]: files ? files[0] || null : value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (value === null) return;
      // locked fields can't change, so don't send them
      if (locked && ["name", "address", "city", "state"].includes(key)) return;
      data.append(key, value);
    });

    try {
      if (shop) {
        data.append("_method", "PUT");
        await api.post("/api/vendor/shop", data);
        toast.success("Shop updated");
      } else {
        await api.post("/api/vendor/shop", data);
        toast.success("Shop created");
      }
      onSaved();
    } catch (err) {
      saveError(err, setErrors, "Could not save your shop");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Shop name" error={errors.name} hint={locked ? "Locked after you submit for verification." : undefined}>
        <input name="name" value={form.name} onChange={onChange} required disabled={locked} className={inputCls} />
      </Field>

      <Field label="Shop phone" error={errors.phone} hint="Nigerian number, e.g. 08012345678">
        <input name="phone" value={form.phone} onChange={onChange} required inputMode="tel" className={inputCls} />
      </Field>

      <div className="sm:col-span-2">
        <Field label="Address" error={errors.address}>
          <input name="address" value={form.address} onChange={onChange} required disabled={locked} className={inputCls} />
        </Field>
      </div>

      <Field label="City" error={errors.city}>
        <input name="city" value={form.city} onChange={onChange} required disabled={locked} className={inputCls} />
      </Field>

      <Field label="State" error={errors.state}>
        <input name="state" value={form.state} onChange={onChange} required disabled={locked} className={inputCls} />
      </Field>

      <div className="sm:col-span-2">
        <Field label="About your shop (optional)" error={errors.description}>
          <textarea name="description" rows={3} value={form.description} onChange={onChange} className={inputCls} />
        </Field>
      </div>

      <div className="sm:col-span-2">
        <Field label="Logo (optional)" error={errors.logo}>
          <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={onChange} className="block w-full text-sm" />
        </Field>
      </div>

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {busy ? "Saving..." : shop ? "Save changes" : "Create shop"}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- verification
function VerificationForm({ shop, onSubmitted }) {
  const [banks, setBanks] = useState([]);
  const [form, setForm] = useState({
    business_type: shop.business_type || "individual",
    id_type: shop.kyc.id_type || "nin",
    id_document: null,
    selfie: null,
    address_proof: null,
    cac_number: shop.kyc.cac_number || "",
    cac_certificate: null,
    tin: shop.kyc.tin || "",
    bank_code: "",
    account_number: "",
    account_name: shop.kyc.account_name || "",
    accept_terms: false,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get("/api/vendor/banks")
      .then((res) => setBanks(res.data.banks))
      .catch(() => toast.error("Could not load the bank list", { id: "banks" }));
  }, []);

  const isBusiness = form.business_type === "registered_business";

  const onChange = (e) => {
    const { name, value, files, type, checked } = e.target;
    setForm((f) => ({
      ...f,
      [name]: type === "checkbox" ? checked : files ? files[0] || null : value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (value === null || value === "" || value === false) return;
      data.append(key, value === true ? "1" : value);
    });

    try {
      await api.post("/api/vendor/shop/verification", data);
      toast.success("Submitted for review");
      onSubmitted();
    } catch (err) {
      saveError(err, setErrors, "Could not submit your documents");
    } finally {
      setBusy(false);
    }
  };

  const onFile = (has) => (has ? "On file. Upload a new one only to replace it." : undefined);

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="rounded-xl bg-gray-50 p-4 text-sm dark:bg-gray-900/40">
        <p className="font-medium">What you'll need</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700 dark:text-gray-300">
          <li>A valid government ID in your name (NIN, passport, driver's licence or voter's card).</li>
          <li>A selfie of you holding that ID, with your face and the ID details clearly visible.</li>
          <li>Proof of address: a utility bill, tenancy agreement or bank statement from the last 3 months.</li>
          <li>Registered business: your CAC number (RC or BN) and certificate. Individual sellers can skip this.</li>
          <li>A bank account in your name or your business's name. Payouts only ever go to this account.</li>
        </ul>
        <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">
          Your documents are stored privately and only used by our review team to verify your shop.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">I am selling as</legend>
        {[
          ["individual", "An individual"],
          ["registered_business", "A registered business (CAC)"],
        ].map(([value, label]) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input type="radio" name="business_type" value={value} checked={form.business_type === value} onChange={onChange} />
            {label}
          </label>
        ))}
        {errors.business_type && <p className="text-xs text-rose-600">{errors.business_type[0]}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ID type" error={errors.id_type}>
          <select name="id_type" value={form.id_type} onChange={onChange} className={inputCls}>
            {ID_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Field>

        <Field label="ID photo or scan" error={errors.id_document} hint={onFile(shop.kyc.has_id_document) || "JPG, PNG, WebP or PDF, up to 5 MB"}>
          <input name="id_document" type="file" accept="image/*,application/pdf" onChange={onChange} className="block w-full text-sm" />
        </Field>

        <Field label="Selfie holding your ID" error={errors.selfie} hint={onFile(shop.kyc.has_selfie) || "JPG, PNG or WebP, up to 5 MB"}>
          <input name="selfie" type="file" accept="image/*" onChange={onChange} className="block w-full text-sm" />
        </Field>

        <Field label="Proof of address" error={errors.address_proof} hint={onFile(shop.kyc.has_address_proof) || "Dated within the last 3 months"}>
          <input name="address_proof" type="file" accept="image/*,application/pdf" onChange={onChange} className="block w-full text-sm" />
        </Field>
      </div>

      {isBusiness && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="CAC number" error={errors.cac_number} hint="As printed on the certificate, e.g. RC1234567 or BN1234567">
            <input name="cac_number" value={form.cac_number} onChange={onChange} className={inputCls} />
          </Field>

          <Field label="CAC certificate" error={errors.cac_certificate} hint={onFile(shop.kyc.has_cac_certificate) || "JPG, PNG, WebP or PDF, up to 5 MB"}>
            <input name="cac_certificate" type="file" accept="image/*,application/pdf" onChange={onChange} className="block w-full text-sm" />
          </Field>
        </div>
      )}

      <Field label="Tax ID (TIN, optional)" error={errors.tin}>
        <input name="tin" value={form.tin} onChange={onChange} className={`${inputCls} sm:w-1/2`} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bank" error={errors.bank_code}>
          <select name="bank_code" value={form.bank_code} onChange={onChange} required className={inputCls}>
            <option value="">Choose your bank</option>
            {banks.map((b) => (
              <option key={b.code} value={b.code}>{b.name}</option>
            ))}
          </select>
        </Field>

        <Field label="Account number" error={errors.account_number}>
          <input name="account_number" value={form.account_number} onChange={onChange} required inputMode="numeric" maxLength={10} className={inputCls} />
        </Field>

        <div className="sm:col-span-2">
          <Field label="Account name" error={errors.account_name} hint="Exactly as your bank shows it">
            <input name="account_name" value={form.account_name} onChange={onChange} required className={inputCls} />
          </Field>
        </div>
      </div>

      <div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="accept_terms" checked={form.accept_terms} onChange={onChange} className="mt-1" />
          <span>I confirm that everything I've submitted is true, and I accept the seller terms.</span>
        </label>
        {errors.accept_terms && <p className="mt-1 text-xs text-rose-600">{errors.accept_terms[0]}</p>}
      </div>

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
      >
        {busy ? "Submitting..." : "Submit for verification"}
      </button>
    </form>
  );
}

// What was submitted (read-only), shown while a shop is pending, approved or suspended
function SubmittedSummary({ shop }) {
  const k = shop.kyc;
  const idLabel = ID_TYPES.find((t) => t.value === k.id_type)?.label ?? k.id_type;

  const rows = [
    ["Selling as", shop.business_type === "registered_business" ? "Registered business" : "Individual"],
    ["ID", `${idLabel}${k.has_id_document ? " (uploaded)" : ""}`],
    ["Selfie", k.has_selfie ? "Uploaded" : "Missing"],
    ["Proof of address", k.has_address_proof ? "Uploaded" : "Missing"],
    ...(shop.business_type === "registered_business"
      ? [["CAC number", k.cac_number || "Missing"]]
      : []),
    ["Bank", k.bank_name ? `${k.bank_name}, account ending ${k.account_last4}` : "Missing"],
    ["Account name", k.account_name],
  ];

  return (
    <dl className="divide-y divide-gray-200 rounded-xl border border-gray-200 text-sm dark:divide-gray-700 dark:border-gray-700">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 px-4 py-2.5">
          <dt className="text-gray-600 dark:text-gray-400">{label}</dt>
          <dd className="text-right font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------------------------------------------------------------- page
export default function VendorShop() {
  const user = useRequireRole(["vendor"]);
  const [state, setState] = useState({ loaded: false, shop: null, error: false, userId: null });
  const [reloadKey, setReloadKey] = useState(0);

  // Forms call this after saving to fetch the latest shop
  const load = useCallback(() => {
    const userId = user?.id;
    setState((current) =>
      current.userId === userId
        ? { ...current, loaded: false, error: false }
        : { loaded: false, shop: null, error: false, userId },
    );
    setReloadKey((k) => k + 1);
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const userId = user.id;

    api
      .get("/api/vendor/shop")
      .then((res) => {
        if (active) setState({ loaded: true, shop: res.data.data, error: false, userId });
      })
      .catch((err) => {
        console.error(err);
        toast.error("Could not load your shop", { id: "load-shop" });
        if (active) {
          setState((current) => ({
            loaded: true,
            shop: current.userId === userId ? current.shop : null,
            error: true,
            userId,
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [user, reloadKey]);

  if (!user) return null;

  const currentState =
    state.userId === user.id
      ? state
      : { loaded: false, shop: null, error: false, userId: user.id };
  const { shop } = currentState;
  const banner = shop ? BANNER[shop.verification_status] : null;
  const canSubmit = shop && ["unsubmitted", "rejected"].includes(shop.verification_status);

  return (
    <SidebarLayout>
      <div className="max-w-3xl space-y-10">
        <h1 className="text-2xl font-semibold">My shop</h1>

        {!currentState.loaded && <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>}

        {currentState.error && (
          <div role="alert" className="space-y-2 text-sm text-rose-600">
            <p>Could not load your shop. Please try again.</p>
            <button type="button" onClick={load} className="font-medium underline">
              Retry
            </button>
          </div>
        )}

        {currentState.loaded && !currentState.error && !shop && (
          <section className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Create your shop to start selling. You'll verify it in the next step.
            </p>
            <ShopDetailsForm shop={null} onSaved={load} />
          </section>
        )}

        {currentState.loaded && shop && (
          <>
            <section className={`rounded-xl border p-5 ${TONES[banner[0]]}`}>
              <h2 className="font-semibold">{banner[1]}</h2>
              <p className="mt-1 text-sm">{banner[2] ?? shop.rejection_reason}</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-semibold">Shop details</h2>
              {/* key remounts the form with fresh values after each save */}
              <ShopDetailsForm key={`${shop.id}-${shop.verification_status}-${shop.name}-${shop.phone}`} shop={shop} onSaved={load} />
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-semibold">Verification</h2>
              {canSubmit ? (
                <VerificationForm key={shop.verification_status} shop={shop} onSubmitted={load} />
              ) : (
                <SubmittedSummary shop={shop} />
              )}
            </section>
          </>
        )}
      </div>
    </SidebarLayout>
  );
}
