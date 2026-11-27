import { Link } from "react-router-dom";
import clsx from "clsx";
import Placeholder from "../assets/images/products/dummy_product.png";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;

const CheckIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
    />
  </svg>
);

const ProductCard = ({
  id,
  name,
  brand,
  product_image,
  initial_price,
  selling_price,
  merchant,
  verified,
  stock,
}) => {
  const discount =
    initial_price > selling_price
      ? Math.round(((initial_price - selling_price) / initial_price) * 100)
      : 0;
  const soldOut = stock === 0;
  const lowStock = stock > 0 && stock <= 5;

  return (
    <Link
      to={`/product/${id}`}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
    >
      <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-colors group-hover:border-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:group-hover:border-gray-500">
        {/* Photo: always on white so product shots with white backgrounds blend in */}
        <div className="relative aspect-[4/3] bg-white">
          <img
            className={clsx(
              "h-full w-full object-contain p-5",
              soldOut && "opacity-40",
            )}
            src={product_image || Placeholder}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = Placeholder;
            }}
            alt={name}
            loading="lazy"
          />

          {discount > 0 && !soldOut && (
            <span className="absolute left-3 top-3 rounded-md bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
              <span aria-hidden="true">-{discount}%</span>
              <span className="sr-only">{discount}% off</span>
            </span>
          )}

          {soldOut && (
            <span className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-md bg-gray-900 px-2.5 py-1 text-xs font-medium text-white">
              Out of stock
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">{brand}</p>

          <h3 className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-gray-900 group-hover:text-indigo-600 dark:text-gray-100 dark:group-hover:text-indigo-400">
            {name}
          </h3>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-lg font-semibold text-gray-900 dark:text-white">
              {naira(selling_price)}
            </span>
            {discount > 0 && (
              <del className="text-sm text-gray-500 dark:text-gray-400">
                {naira(initial_price)}
              </del>
            )}
          </div>

          {lowStock && (
            <p className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
              Only {stock} left
            </p>
          )}

          <div className="mt-auto pt-4">
            <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs dark:border-gray-700">
              <span className="truncate text-gray-600 dark:text-gray-400">
                {merchant}
              </span>
              {verified ? (
                <span className="inline-flex shrink-0 items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckIcon />
                  Verified
                </span>
              ) : (
                <span className="shrink-0 text-gray-400 dark:text-gray-500">
                  Unverified
                </span>
              )}
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default ProductCard;
