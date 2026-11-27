import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import clsx from "clsx";
import toast from "react-hot-toast";
import useCart from "../context/useCart";
import Header from "../components/Header";
import Placeholder from "../assets/images/products/dummy_product.png";
import api from "../api";

const ProductDetail = () => {
  const { id } = useParams();
  // The answer for one product id; while it doesn't match the current id we are loading
  const [result, setResult] = useState({ id: null, product: null, status: "loading" });
  const status = result.id === id ? result.status : "loading";
  const product = result.id === id ? result.product : null;
  const { items, addItem } = useCart();

  useEffect(() => {
    let active = true;

    api
      .get(`/api/products/${id}`)
      .then((res) => {
        if (!active) return;
        setResult({ id, product: res.data.data, status: "ready" });
      })
      .catch((err) => {
        if (!active) return;
        setResult({
          id,
          product: null,
          status: err.response?.status === 404 ? "notfound" : "error",
        });
      });

    return () => {
      active = false;
    };
  }, [id]);

  const inCart = product ? (items.find((i) => i.id === product.id)?.quantity ?? 0) : 0;

  const discount =
    product && product.initial_price > product.selling_price
      ? Math.round(
          ((product.initial_price - product.selling_price) / product.initial_price) * 100,
        )
      : 0;

  return (
    <>
      <Header />

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link
          to="/products"
          className="text-sm text-indigo-600 hover:underline dark:text-indigo-400"
        >
          ← Back to products
        </Link>

        {status === "loading" && (
          <p className="mt-8 text-sm text-gray-500 dark:text-gray-400">Loading...</p>
        )}

        {status === "notfound" && (
          <p className="mt-8 text-gray-700 dark:text-gray-300">
            This product doesn't exist or is no longer available.
          </p>
        )}

        {status === "error" && (
          <p className="mt-8 text-rose-600">Could not load this product. Please try again.</p>
        )}

        {status === "ready" && product && (
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div className="aspect-square overflow-hidden rounded-3xl border-2 border-gray-300 bg-gray-100 p-6 dark:border-gray-700 dark:bg-gray-700">
              <img
                className="h-full w-full object-contain"
                src={product.product_image || Placeholder}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = Placeholder;
                }}
                alt={product.name}
              />
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.25em] text-gray-600 dark:text-gray-400">
                <span>{product.merchant}</span>
                <span
                  className={clsx(
                    product.verified
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400",
                  )}
                >
                  {product.verified ? "Verified" : "Unverified"}
                </span>
              </div>

              <h1 className="text-2xl font-semibold text-gray-900 dark:text-white sm:text-3xl">
                {product.name}
              </h1>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                  {product.brand}
                </span>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                  {product.category}
                </span>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <p className="text-3xl font-semibold text-emerald-600 dark:text-emerald-400">
                  ₦{product.selling_price.toLocaleString()}
                </p>
                {discount > 0 && (
                  <>
                    <p className="text-lg text-gray-500 line-through dark:text-gray-400">
                      ₦{product.initial_price.toLocaleString()}
                    </p>
                    <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                      {discount}% off
                    </span>
                  </>
                )}
              </div>

              {product.discount?.status === "active" && product.discount.ends_at && (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Sale ends{" "}
                  {new Date(product.discount.ends_at).toLocaleDateString("en-NG", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              )}

              <p
                className={clsx(
                  "text-sm font-medium",
                  product.stock > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400",
                )}
              >
                {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={product.is_own || product.stock === 0 || inCart >= product.stock}
                  onClick={() => {
                    addItem(product);
                    toast.success("Added to cart");
                  }}
                  className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {product.is_own
                    ? "This is your own product"
                    : product.stock === 0
                    ? "Out of stock"
                    : inCart >= product.stock
                      ? "All available units in cart"
                      : "Add to cart"}
                </button>
                {inCart > 0 && (
                  <Link
                    to="/cart"
                    className="text-sm text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    View cart ({inCart})
                  </Link>
                )}
              </div>

              <p className="leading-7 text-gray-700 dark:text-gray-300">{product.desc}</p>
            </div>
          </div>
        )}
      </main>
    </>
  );
};

export default ProductDetail;
