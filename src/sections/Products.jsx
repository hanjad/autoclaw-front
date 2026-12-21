import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import ProductCardSkeleton from "../components/ProductCardSkeleton";
import api from "../api";

// Home-page preview: the latest `quantity` products from the API
const Products = ({ quantity = 8 }) => {
  // The answer for one `quantity`; while it doesn't match we are loading
  const [result, setResult] = useState({ quantity: null, products: [], failed: false });
  const status =
    result.quantity !== quantity ? "loading" : result.failed ? "error" : "ready";
  const products = result.products;

  useEffect(() => {
    const controller = new AbortController();

    api
      .get("/api/products", {
        params: { per_page: quantity },
        signal: controller.signal,
      })
      .then((res) => {
        setResult({ quantity, products: res.data.data, failed: false });
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        console.error("Could not load products", err);
        setResult({ quantity, products: [], failed: true });
      });

    return () => controller.abort();
  }, [quantity]);

  return (
    <section
      id="products"
      className="space-y-8 flex flex-col items-center pt-30"
    >
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
          Products
        </h1>
        <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
          Explore the latest automotive parts and accessories with competitive
          pricing.
        </p>
      </div>

      {status === "loading" && <ProductCardSkeleton count={quantity} />}

      {status === "error" && (
        <p className="text-sm text-rose-600">
          Could not load products. Please try again.
        </p>
      )}

      {status === "ready" && products?.length === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          No products yet.
        </p>
      )}

      {status === "ready" && products?.length > 0 && (
        <div className="grid w-full max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {products.map((p) => (
            <ProductCard key={p.id} {...p} />
          ))}
        </div>
      )}

      <Link
        to="/products"
        className="inline-block bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded m-3 mt-6"
      >
        View more 👉
      </Link>
    </section>
  );
};

export default Products;
