import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import SidebarLayout from "../../components/SidebarLayout";
import useRequireRole from "../../useRequireRole";
import api from "../../api";

const TABS = [
  { key: "pending", label: "Pending review" },
  { key: "approved", label: "Verified" },
  { key: "rejected", label: "Declined" },
  { key: "suspended", label: "Suspended" },
  { key: "unsubmitted", label: "Not submitted" },
  { key: "all", label: "All" },
];

const BADGE = {
  pending: ["Pending review", "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"],
  approved: ["Verified", "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"],
  rejected: ["Declined", "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"],
  suspended: ["Suspended", "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300"],
  unsubmitted: ["Not submitted", "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"],
};

const ID_LABEL = {
  nin: "NIN",
  passport: "International passport",
  drivers_license: "Driver's licence",
  voters_card: "Voter's card",
};

const inputCls =
  "rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";

const fmt = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })
    : "-";

// Documents sit behind an authenticated endpoint, so fetch them as a file and open that
const openDocument = async (shopId, type) => {
  const win = window.open("", "_blank"); // opened right away so pop-up blockers allow it
  if (!win) {
    toast.error("Pop-up blocked. Please allow pop-ups to open the document.");
    return;
  }
  try {
    const res = await api.get(`/api/admin/shops/${shopId}/documents/${type}`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    win.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch {
    win.close();
    toast.error("Could not open the document");
  }
};

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="text-gray-600 dark:text-gray-400">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function Review({ shop, onDecided }) {
  const k = shop.kyc;
  const [pendingDecision, setPendingDecision] = useState(null); // "reject" | "suspend"
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const decide = async (decision) => {
    setBusy(true);
    try {
      await api.put(`/api/admin/shops/${shop.id}/verification`, {
        decision,
        reason: reason || undefined,
      });
      toast.success("Done");
      onDecided();
    } catch (err) {
      const errors = err.response?.data?.errors;
      toast.error(errors?.reason?.[0] || err.response?.data?.message || "Could not save the decision");
    } finally {
      setBusy(false);
    }
  };

  const docs = [
    ["id_document", "ID", k.has_id_document],
    ["selfie", "Selfie with ID", k.has_selfie],
    ["address_proof", "Proof of address", k.has_address_proof],
    ["cac_certificate", "CAC certificate", k.has_cac_certificate],
  ].filter(([, , has]) => has);

  const matchBadge =
    k.bank_name_match === true
      ? ["Matches the owner or business", "text-emerald-600 dark:text-emerald-400"]
      : k.bank_name_match === false
        ? ["Does NOT match, check carefully", "text-rose-600 dark:text-rose-400"]
        : ["Not checked automatically", "text-gray-500 dark:text-gray-400"];

  return (
    <div className="mt-4 space-y-4 rounded-xl bg-gray-50 p-4 text-sm dark:bg-gray-900/40">
      <dl className="divide-y divide-gray-200 dark:divide-gray-700">
        <Row label="Owner">{shop.vendor?.name} ({shop.vendor?.email}, {shop.vendor?.phone})</Row>
        <Row label="Shop phone">{shop.phone}</Row>
        <Row label="Address">{shop.address}, {shop.city}, {shop.state}</Row>
        <Row label="Selling as">{shop.business_type === "registered_business" ? "Registered business" : "Individual"}</Row>
        <Row label="ID type">{ID_LABEL[k.id_type] ?? "-"}</Row>
        {shop.business_type === "registered_business" && (
          <Row label="CAC number">
            {k.cac_number}{" "}
            <a href="https://search.cac.gov.ng/home" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline dark:text-indigo-400">
              check on CAC
            </a>
          </Row>
        )}
        <Row label="TIN">{k.tin || "-"}</Row>
        <Row label="Bank">{k.bank_name ? `${k.bank_name}, ending ${k.account_last4}` : "-"}</Row>
        <Row label="Account name given">{k.account_name || "-"}</Row>
        <Row label="Account name from bank">{k.bank_account_name || "-"}</Row>
        <Row label="Name check"><span className={matchBadge[1]}>{matchBadge[0]}</span></Row>
        <Row label="Submitted">{fmt(k.submitted_at)}</Row>
      </dl>

      {docs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {docs.map(([type, label]) => (
            <button
              key={type}
              type="button"
              onClick={() => openDocument(shop.id, type)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-white dark:border-gray-700 dark:hover:bg-white/5"
            >
              View {label}
            </button>
          ))}
        </div>
      )}

      {shop.verification_status === "pending" && (
        <p className="text-xs text-gray-600 dark:text-gray-400">
          Before approving: the ID name matches the owner and the bank account name, the selfie matches the ID photo,
          the CAC number is Active on the CAC search (certificates can be faked), and the address proof is recent.
        </p>
      )}

      {shop.rejection_reason && ["rejected", "suspended"].includes(shop.verification_status) && (
        <p className="text-xs text-gray-600 dark:text-gray-400">Reason given: {shop.rejection_reason}</p>
      )}

      {pendingDecision && (
        <div className="space-y-2">
          <label className="block text-xs font-medium">
            Reason (the vendor will see this)
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={`${inputCls} w-full`}
            placeholder={pendingDecision === "reject" ? "e.g. The ID photo is blurry. Please upload a clearer scan." : "e.g. Multiple buyer complaints about counterfeit parts."}
          />
          <div className="flex gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => decide(pendingDecision)}
              className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {pendingDecision === "reject" ? "Decline shop" : "Suspend shop"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingDecision(null);
                setReason("");
              }}
              className="rounded-lg border border-gray-300 px-3 py-1.5 dark:border-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!pendingDecision && (
        <div className="flex flex-wrap gap-3">
          {["pending", "suspended"].includes(shop.verification_status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => decide("approve")}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {shop.verification_status === "suspended" ? "Reinstate and verify" : "Approve"}
            </button>
          )}
          {shop.verification_status === "pending" && (
            <button
              type="button"
              onClick={() => setPendingDecision("reject")}
              className="rounded-lg border border-rose-300 px-3 py-1.5 text-rose-600 dark:border-rose-800"
            >
              Decline
            </button>
          )}
          {shop.verification_status !== "suspended" && (
            <button
              type="button"
              onClick={() => setPendingDecision("suspend")}
              className="rounded-lg border border-gray-300 px-3 py-1.5 dark:border-gray-700"
            >
              Suspend shop
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminShops() {
  const user = useRequireRole(["admin"]);
  const [shops, setShops] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 });
  const [status, setStatus] = useState("pending");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [openId, setOpenId] = useState(null);
  const requestIdRef = useRef(0);
  const tabListRef = useRef(null);
  const tabRefs = useRef(new Map());
  const [tabIndicator, setTabIndicator] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const activeTab = tabRefs.current.get(status);
      if (!activeTab) return;
      setTabIndicator({ left: activeTab.offsetLeft, width: activeTab.offsetWidth });
    };

    updateIndicator();
    const observer = new ResizeObserver(updateIndicator);
    if (tabListRef.current) observer.observe(tabListRef.current);
    window.addEventListener("resize", updateIndicator);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateIndicator);
    };
  }, [status]);

  // Debounce the search box
  useEffect(() => {
    const t = setTimeout(() => {
      setQ((current) => {
        if (current === search) return current;
        setPage(1);
        return search;
      });
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setLoadFailed(false);
    try {
      const res = await api.get("/api/admin/shops", {
        params: { status, q: q || undefined, page, per_page: 15 },
      });
      if (requestId !== requestIdRef.current) return;

      const lastPage = res.data.meta.last_page;
      if (lastPage >= 1 && page > lastPage) setPage(lastPage);
      setShops(res.data.data);
      setMeta(res.data.meta);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      console.error(err);
      setLoadFailed(true);
      toast.error("Could not load shops", { id: "load-shops" });
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [status, q, page]);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (!user) return null;

  return (
    <SidebarLayout>
      <div className="max-w-4xl space-y-6">
        <h1 className="text-2xl font-semibold">Shops</h1>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            ref={tabListRef}
            role="group"
            aria-label="Shop verification status"
            className="relative flex w-full flex-nowrap gap-1 overflow-x-auto rounded-lg bg-gray-100 p-1 dark:bg-gray-800 lg:w-auto"
          >
            <span
              aria-hidden="true"
              className="absolute bottom-1 left-0 top-1 rounded-md bg-white shadow-sm transition-[transform,width] duration-300 ease-out dark:bg-gray-700"
              style={{ transform: `translateX(${tabIndicator.left}px)`, width: tabIndicator.width }}
            />
            {TABS.map((tab) => (
              <button
                key={tab.key}
                ref={(element) => {
                  if (element) tabRefs.current.set(tab.key, element);
                  else tabRefs.current.delete(tab.key);
                }}
                type="button"
                aria-pressed={status === tab.key}
                onClick={() => {
                  setStatus(tab.key);
                  setPage(1);
                  setOpenId(null);
                }}
                className={`relative z-10 flex-none rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  status === tab.key
                    ? "text-gray-900 dark:text-white"
                    : "text-gray-600 dark:text-gray-400"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shop, city or owner..."
            className={`${inputCls} lg:w-72`}
          />
        </div>

        {loading ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        ) : loadFailed ? (
          <div className="flex items-center gap-3 text-sm">
            <p className="text-rose-600">Could not load shops.</p>
            <button type="button" onClick={() => loadRef.current()} className="text-indigo-600 underline">Try again</button>
          </div>
        ) : shops.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No shops here.</p>
        ) : (
          <ul className="divide-y divide-gray-200 rounded-2xl border border-gray-300 dark:divide-gray-700 dark:border-gray-700">
            {shops.map((shop) => {
              const [badgeText, badgeCls] = BADGE[shop.verification_status] ?? BADGE.unsubmitted;
              const open = openId === shop.id;

              return (
                <li key={shop.id} className="p-4 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        <span className="truncate">{shop.name}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeCls}`}>{badgeText}</span>
                      </p>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {shop.city}, {shop.state}
                        {shop.vendor && `, owner ${shop.vendor.name}`}
                        {`, ${shop.products_count ?? 0} products`}
                        {shop.kyc.submitted_at && `, submitted ${fmt(shop.kyc.submitted_at)}`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : shop.id)}
                      aria-expanded={open}
                      className="flex-none rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-white/5"
                    >
                      {open ? "Close" : "Review"}
                    </button>
                  </div>

                  {open && (
                    <Review
                      shop={shop}
                      onDecided={() => {
                        setOpenId(null);
                        loadRef.current();
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {!loading && !loadFailed && meta.last_page > 1 && (
          <div className="flex items-center gap-4 text-sm">
            <button
              type="button"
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
              type="button"
              onClick={() => setPage((n) => n + 1)}
              disabled={meta.current_page >= meta.last_page}
              className="rounded-lg border border-gray-300 px-3 py-1 disabled:opacity-40 dark:border-gray-700"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
