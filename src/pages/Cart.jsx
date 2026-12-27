import { Link } from "react-router-dom";
import { MinusIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import Header from "../components/Header";
import Placeholder from "../assets/images/products/dummy_product.png";
import useCart from "../context/useCart";

const naira = (n) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;

const stepBtn =
  "flex size-8 items-center justify-center rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-white/5";

const Cart = () => {
  const { items, count, subtotal, setQuantity, removeItem, clear } = useCart();

  return (
    <>
      <Header />

      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Your cart</h1>

        {items.length === 0 ? (
          <div className="mt-8 space-y-4">
            <p className="text-gray-600 dark:text-gray-400">Your cart is empty.</p>
            <Link
              to="/products"
              className="inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Browse products
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 dark:divide-gray-700 dark:border-gray-700">
              {items.map((item) => (
                <li key={item.id} className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                  <Link
                    to={`/product/${item.id}`}
                    className="size-16 flex-none sm:size-20 overflow-hidden rounded-lg bg-white"
                  >
                    <img
                      src={item.image || Placeholder}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = Placeholder;
                      }}
                      alt={item.name}
                      className="h-full w-full object-contain p-2"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/product/${item.id}`}
                          className="line-clamp-2 text-sm font-medium text-gray-900 hover:text-indigo-600 dark:text-gray-100 dark:hover:text-indigo-400"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          {item.merchant}
                        </p>
                      </div>
                      <p className="flex-none text-sm font-semibold text-gray-900 dark:text-white">
                        {naira(item.price * item.quantity)}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className={stepBtn}
                          onClick={() => setQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          <MinusIcon aria-hidden="true" className="size-4" />
                        </button>
                        <span className="w-8 text-center text-sm text-gray-900 dark:text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className={stepBtn}
                          onClick={() => setQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <PlusIcon aria-hidden="true" className="size-4" />
                        </button>
                        <span className="ml-2 hidden text-xs sm:inline text-gray-500 dark:text-gray-400">
                          {naira(item.price)} each
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="flex items-center gap-1 text-sm text-rose-600 hover:underline"
                      >
                        <TrashIcon aria-hidden="true" className="size-4" />
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="h-fit space-y-4 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Summary</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-600 dark:text-gray-400">Items</dt>
                  <dd className="text-gray-900 dark:text-white">{count}</dd>
                </div>
                <div className="flex justify-between text-base font-semibold">
                  <dt className="text-gray-900 dark:text-white">Subtotal</dt>
                  <dd className="text-gray-900 dark:text-white">{naira(subtotal)}</dd>
                </div>
              </dl>

              <Link
                to="/checkout"
                className="block w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Checkout
              </Link>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Prices and stock are confirmed when you pay.
              </p>

              <button
                type="button"
                onClick={clear}
                className="text-xs text-gray-500 hover:underline dark:text-gray-400"
              >
                Clear cart
              </button>
            </aside>
          </div>
        )}
      </main>
    </>
  );
};

export default Cart;
