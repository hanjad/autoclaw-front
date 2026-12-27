import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarLayout from "../../components/SidebarLayout";
import useRequireRole from "../../useRequireRole";
import api from "../../api";

const TONES = {
  amber: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100",
  blue: "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-100",
  green: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-100",
  red: "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-100",
};

// What the vendor should do next, by shop state
const bannerFor = (shop) => {
  if (!shop) {
    return {
      tone: "amber",
      title: "Set up your shop",
      text: "Create your shop to start listing products.",
      cta: "Create shop",
    };
  }

  switch (shop.verification_status) {
    case "pending":
      return {
        tone: "blue",
        title: "Your shop is under review",
        text: "We're checking your documents. The result will show here.",
      };
    case "approved":
      return {
        tone: "green",
        title: "Your shop is verified",
        text: "Buyers see a Verified badge on your products.",
      };
    case "rejected":
      return {
        tone: "red",
        title: "Verification was declined",
        text: shop.rejection_reason,
        cta: "Fix and resubmit",
      };
    case "suspended":
      return {
        tone: "red",
        title: "Your shop is suspended",
        text: `${shop.rejection_reason || ""} Your products are hidden from buyers. Contact support.`,
      };
    default:
      return {
        tone: "amber",
        title: "Get your shop verified",
        text: "Submit your ID, address and bank details. Verified shops are trusted more and are required for payouts.",
        cta: "Start verification",
      };
  }
};

export default function VendorDashboard() {
  const user = useRequireRole(["vendor"]);
  const [data, setData] = useState({ loaded: false, failed: false, shop: null, products: 0 });

  useEffect(() => {
    if (!user) return;
    let active = true;

    Promise.all([
      api.get("/api/vendor/shop"),
      api.get("/api/vendor/products", { params: { per_page: 1 } }),
    ])
      .then(([shop, products]) => {
        if (!active) return;
        setData({
          loaded: true,
          failed: false,
          shop: shop.data.data,
          products: products.data.meta.total,
        });
      })
      .catch(() => {
        if (active) setData({ loaded: true, failed: true, shop: null, products: 0 });
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const banner = bannerFor(data.shop);

  return (
    <SidebarLayout>
      <div className="max-w-3xl space-y-6">
        <h1 className="text-2xl font-semibold">Welcome, {user.firstname}</h1>

        {!data.loaded && <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>}

        {data.failed && (
          <p className="text-sm text-rose-600">Could not load your dashboard. Please refresh.</p>
        )}

        {data.loaded && !data.failed && (
          <>
            <section className={`rounded-xl border p-5 ${TONES[banner.tone]}`}>
              <h2 className="font-semibold">{banner.title}</h2>
              {banner.text && <p className="mt-1 text-sm">{banner.text}</p>}
              {banner.cta && (
                <Link
                  to="/vendor/shop"
                  className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  {banner.cta}
                </Link>
              )}
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Link
                to="/vendor/products"
                className="rounded-xl border border-gray-200 p-5 hover:border-gray-400 dark:border-gray-700 dark:hover:border-gray-500"
              >
                <p className="text-sm text-gray-600 dark:text-gray-400">Products</p>
                <p className="mt-1 text-3xl font-semibold">{data.products}</p>
                <p className="mt-2 text-sm text-indigo-600 dark:text-indigo-400">Manage products</p>
              </Link>

              <Link
                to="/vendor/shop"
                className="rounded-xl border border-gray-200 p-5 hover:border-gray-400 dark:border-gray-700 dark:hover:border-gray-500"
              >
                <p className="text-sm text-gray-600 dark:text-gray-400">Shop</p>
                <p className="mt-1 truncate text-xl font-semibold">
                  {data.shop ? data.shop.name : "Not created yet"}
                </p>
                <p className="mt-2 text-sm text-indigo-600 dark:text-indigo-400">
                  {data.shop ? "Shop and verification" : "Create your shop"}
                </p>
              </Link>
            </section>
          </>
        )}
      </div>
    </SidebarLayout>
  );
}
