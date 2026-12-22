import { useState } from "react";
import { Dialog, DialogPanel } from "@headlessui/react";
import { Bars3Icon, ShoppingCartIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import SearchForm from "./SearchForm";
import UserMenu, { UserMenuContent } from "./UserMenu";
import useAuthUser from "../useAuthUser";
import useCart from "../context/useCart";

const linkCls =
    "text-sm font-semibold text-gray-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400";
const mobileLinkCls =
    "block rounded-lg px-3 py-2 text-base font-semibold text-gray-900 hover:bg-gray-50 dark:text-white dark:hover:bg-white/5";

const Brand = () => (
    <Link to="/" className="flex items-center gap-2">
      <img src="/logo.png" alt="" className="h-9 w-9" />
      <span className="text-2xl font-bold">Autoclaw</span>
    </Link>
);

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const user = useAuthUser();
  const { count } = useCart();
  const close = () => setMenuOpen(false);

  const links = [
    { to: "/products", label: "Shop" },
    // Registration is for signed-out visitors only
    ...(user ? [] : [{ to: "/register?role=vendor", label: "Sell on Autoclaw" }]),
  ];

  return (
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
        <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 lg:px-8">
          <Brand />

          {/* Full-width second row on phones */}
          <SearchForm id="header-search" className="order-last w-full lg:order-none lg:w-auto lg:flex-1" />

          <div className="hidden items-center gap-6 lg:flex">
            {links.map((l) => (
                <Link key={l.to} to={l.to} className={linkCls}>
                  {l.label}
                </Link>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-4 lg:ml-0">
            <Link to="/cart" className={`relative p-1 ${linkCls}`}>
              <ShoppingCartIcon aria-hidden="true" className="size-6" />
              <span className="sr-only">Cart, {count} items</span>
              {count > 0 && (
                  <span aria-hidden="true" className="absolute -right-2 -top-1 rounded-full bg-indigo-600 px-1.5 text-xs font-semibold text-white">
                {count}
              </span>
              )}
            </Link>

            <div className="hidden lg:block">
              {user ? (
                  <UserMenu user={user} />
              ) : (
                  <Link to="/login" className={linkCls}>
                    Log in
                  </Link>
              )}
            </div>

            <button type="button" onClick={() => setMenuOpen(true)} className="p-1 text-gray-700 lg:hidden dark:text-gray-300">
              <span className="sr-only">Open menu</span>
              <Bars3Icon aria-hidden="true" className="size-6" />
            </button>
          </div>
        </nav>

        <Dialog open={menuOpen} onClose={setMenuOpen} className="lg:hidden">
          <div className="fixed inset-0 z-50 bg-black/30" />
          <DialogPanel className="fixed inset-y-0 right-0 z-50 w-full overflow-y-auto bg-white p-4 sm:max-w-sm dark:bg-gray-900">
            <div className="flex items-center justify-between text-gray-900 dark:text-white">
              <Brand />
              <button type="button" onClick={close} className="p-1">
                <span className="sr-only">Close menu</span>
                <XMarkIcon aria-hidden="true" className="size-6" />
              </button>
            </div>

            <div className="mt-6 space-y-1">
              {links.map((l) => (
                  <Link key={l.to} to={l.to} onClick={close} className={mobileLinkCls}>
                    {l.label}
                  </Link>
              ))}
            </div>

            <div className="mt-4 border-t border-gray-200 pt-4 dark:border-white/10">
              {user ? (
                  <UserMenuContent user={user} onNavigate={close} />
              ) : (
                  <Link to="/login" onClick={close} className={mobileLinkCls}>
                    Log in
                  </Link>
              )}
            </div>
          </DialogPanel>
        </Dialog>
      </header>
  );
}