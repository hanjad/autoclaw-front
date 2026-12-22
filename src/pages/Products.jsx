import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import ProductCardSkeleton from "../components/ProductCardSkeleton";
import Header from "../components/Header";
import api from "../api";

const fieldCls =
    "rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";

// Full catalogue page (the home page uses sections/Products.jsx)
const Catalogue = ({ initialQ, initialCategory }) => {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState(initialQ);
  const [filters, setFilters] = useState({
    q: initialQ,
    category: initialCategory,
    sort: "newest",
    page: 1,
  });

  // The answer for one set of filters. While it doesn't match the current filters we are loading.
  const [result, setResult] = useState({
    filters: null,
    products: [],
    meta: { current_page: 1, last_page: 1 },
    failed: false,
  });
  const loading = result.filters !== filters;
  const status = loading ? "loading" : result.failed ? "error" : "ready";
  const { products, meta } = result;

  // Categories for the filter dropdown
  useEffect(() => {
    api
        .get("/api/products/categories")
        .then((res) => setCategories(res.data.categories))
        .catch(() => {});
  }, []);

  // Debounce the search box
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.q === search ? f : { ...f, q: search, page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Load products
  useEffect(() => {
    const controller = new AbortController();

    const params = {
      per_page: 20,
      q: filters.q || undefined,
      category: filters.category || undefined,
      sort: filters.sort,
      page: filters.page,
    };

    api
        .get("/api/products", { params, signal: controller.signal })
        .then((res) => {
          setResult({
            filters,
            products: res.data.data,
            meta: res.data.meta,
            failed: false,
          });
        })
        .catch((err) => {
          if (err.code === "ERR_CANCELED") return;
          console.error("Could not load products", err);
          setResult({
            filters,
            products: [],
            meta: { current_page: 1, last_page: 1 },
            failed: true,
          });
        });

    return () => controller.abort();
  }, [filters]);

  const setFilter = (key, value) =>
      setFilters((f) => ({ ...f, [key]: value, page: 1 }));

  const goToPage = (page) => {
    setFilters((f) => ({ ...f, page }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
      <>
        <Header />

        <section className="space-y-8 mt-5 flex flex-col items-center" id="products">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
              Products
            </h1>
            <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
              Explore the latest automotive parts and accessories with competitive
              pricing.
            </p>
          </div>

          <div className="flex w-full max-w-4xl flex-col gap-3 px-4 sm:flex-row">
            <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search parts, brands..."
                className={`${fieldCls} flex-1`}
            />
            <select
                value={filters.category}
                onChange={(e) => setFilter("category", e.target.value)}
                className={fieldCls}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
              ))}
            </select>
            <select
                value={filters.sort}
                onChange={(e) => setFilter("sort", e.target.value)}
                className={fieldCls}
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>

          {status === "loading" && <ProductCardSkeleton count={20} />}

          {status === "error" && (
              <p className="text-sm text-rose-600">
                Could not load products. Please try again.
              </p>
          )}

          {status === "ready" && products.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No products found.
              </p>
          )}

          {status === "ready" && products.length > 0 && (
              <div className="grid w-full max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {products.map((p) => (
                    <ProductCard key={p.id} {...p} />
                ))}
              </div>
          )}

          {status === "ready" && meta.last_page > 1 && (
              <div className="flex items-center gap-4 text-sm">
                <button
                    onClick={() => goToPage(meta.current_page - 1)}
                    disabled={meta.current_page <= 1}
                    className="rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-1 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-gray-600 dark:text-gray-400">
              Page {meta.current_page} of {meta.last_page}
            </span>
                <button
                    onClick={() => goToPage(meta.current_page + 1)}
                    disabled={meta.current_page >= meta.last_page}
                    className="rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
          )}

        </section>
      </>
  );
};

// Reads ?q= and ?category= from the address. A new navigation starts the filters afresh.
const Products = () => {
  const { key } = useLocation();
  const [params] = useSearchParams();

  return (
      <Catalogue
          key={key}
          initialQ={params.get("q") ?? ""}
          initialCategory={params.get("category") ?? ""}
      />
  );
};

export default Products;