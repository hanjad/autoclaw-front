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
      <section id="products" className="mt-12 space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
            Latest parts
          </h2>
          <Link to="/products" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
            See all parts
          </Link>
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
      </section>
  );
};

export default Products;