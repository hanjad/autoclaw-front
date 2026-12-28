import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  ArrowLeftIcon,
  ArrowRightStartOnRectangleIcon,
  Bars3Icon,
  BuildingStorefrontIcon,
  CubeIcon,
  ShoppingBagIcon,
  BanknotesIcon,
  Squares2X2Icon,
  UserPlusIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import useAuthUser from "../useAuthUser";
import useLogout from "../useLogout";

// What each role sees in its dashboard
const NAV = {
  vendor: [
    { to: "/vendor/dashboard", label: "Dashboard", icon: Squares2X2Icon, end: true },
    { to: "/vendor/products", label: "My products", icon: CubeIcon },
    { to: "/vendor/orders", label: "Orders", icon: ShoppingBagIcon },
    { to: "/vendor/shop", label: "My shop", icon: BuildingStorefrontIcon },
  ],
  admin: [
    { to: "/admin/dashboard", label: "Dashboard", icon: Squares2X2Icon, end: true },
    { to: "/admin/shops", label: "Shops", icon: BuildingStorefrontIcon },
    { to: "/admin/orders", label: "Orders", icon: ShoppingBagIcon },
    { to: "/admin/payouts", label: "Payouts", icon: BanknotesIcon },
    { to: "/admin/invites", label: "Invite admins", icon: UserPlusIcon },
  ],
};

const linkCls = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
    isActive
      ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
      : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
  }`;

const footerBtn =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5";

function SidebarLayout({ children }) {
  const user = useAuthUser();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia("(max-width: 40rem)").matches,
  );
  const openerRef = useRef(null);

  const items = NAV[user?.role] || [];
  const fullName = user ? [user.firstname, user.surname].filter(Boolean).join(" ") : "";

  const closeDrawer = useCallback(() => {
    setOpen(false);
    if (isMobile) openerRef.current?.focus();
  }, [isMobile]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 40rem)");
    const updateIsMobile = () => setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateIsMobile);
    return () => mediaQuery.removeEventListener("change", updateIsMobile);
  }, []);

  // Escape closes the mobile drawer
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeDrawer, open]);

  return (
    <>
      <header className="flex items-center gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-800 sm:hidden">
        <button
          ref={openerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          className="rounded-md p-1 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
        >
          <Bars3Icon aria-hidden="true" className="size-6" />
        </button>
        <span className="font-semibold text-gray-900 dark:text-white">Autoclaw</span>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 sm:hidden"
          onClick={closeDrawer}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Dashboard menu"
        inert={isMobile && !open}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-e border-gray-200 bg-white transition-transform dark:border-gray-800 dark:bg-gray-900 sm:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <Link to="/" className="text-lg font-semibold text-gray-900 dark:text-white">
            Autoclaw
          </Link>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close menu"
            className="rounded-md p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5 sm:hidden"
          >
            <XMarkIcon aria-hidden="true" className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={closeDrawer}
              className={linkCls}
            >
              <item.icon aria-hidden="true" className="size-5 flex-none" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-1 border-t border-gray-200 p-3 dark:border-gray-800">
          {user && (
            <div className="px-3 pb-2">
              <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{fullName}</p>
              <p className="truncate text-xs text-gray-600 dark:text-gray-400">{user.email}</p>
            </div>
          )}
          <Link to="/" className={footerBtn}>
            <ArrowLeftIcon aria-hidden="true" className="size-5 flex-none" />
            Back to store
          </Link>
          <button type="button" onClick={logout} className={footerBtn}>
            <ArrowRightStartOnRectangleIcon aria-hidden="true" className="size-5 flex-none" />
            Log out
          </button>
        </div>
      </aside>

      <div className="p-4 sm:ml-64 sm:p-6">{children}</div>
    </>
  );
}

export default SidebarLayout;
