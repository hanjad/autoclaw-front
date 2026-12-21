import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import {
  ArrowRightStartOnRectangleIcon,
  ClipboardDocumentListIcon,
  ShoppingCartIcon,
  Squares2X2Icon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import useCart from "../context/useCart";
import useLogout from "../useLogout";

// Vendors and admins get a Dashboard link; their other pages (products, shop, shops, invites) live inside it.
// Everyone gets Cart and Log out, so vendors and admins can shop too.
const DASHBOARD = {
  admin: "/admin/dashboard",
  vendor: "/vendor/dashboard",
};

const ROLE_LABEL = { admin: "Admin", vendor: "Vendor" };

const rowCls =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 dark:text-white dark:hover:bg-white/5";

// The menu body: used inside the desktop popover and inline in the mobile menu
export function UserMenuContent({ user, onNavigate }) {
  const { count } = useCart();
  const logout = useLogout();

  const dashboard = DASHBOARD[user.role];
  const fullName = [user.firstname, user.surname].filter(Boolean).join(" ");

  const handleLogout = () => {
    onNavigate?.();
    logout();
  };

  return (
    <div>
      <div className="flex items-center gap-3 p-4">
        <UserCircleIcon aria-hidden="true" className="size-10 flex-none text-gray-400" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
            {fullName}
          </p>
          <p className="truncate text-xs text-gray-600 dark:text-gray-400">{user.email}</p>
          {ROLE_LABEL[user.role] && (
            <span className="mt-1 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
              {ROLE_LABEL[user.role]}
            </span>
          )}
        </div>
      </div>

      <div className="border-t border-gray-100 p-2 dark:border-white/10">
        {dashboard && (
          <Link to={dashboard} onClick={onNavigate} className={rowCls}>
            <Squares2X2Icon aria-hidden="true" className="size-5 flex-none text-gray-500 dark:text-gray-400" />
            Dashboard
          </Link>
        )}

        <Link to="/orders" onClick={onNavigate} className={rowCls}>
          <ClipboardDocumentListIcon aria-hidden="true" className="size-5 flex-none text-gray-500 dark:text-gray-400" />
          My orders
        </Link>

        <Link to="/cart" onClick={onNavigate} className={rowCls}>
          <ShoppingCartIcon aria-hidden="true" className="size-5 flex-none text-gray-500 dark:text-gray-400" />
          Cart
          {count > 0 && (
            <span className="ml-auto rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">
              {count}
              <span className="sr-only"> items</span>
            </span>
          )}
        </Link>
      </div>

      <div className="border-t border-gray-100 p-2 dark:border-white/10">
        <button type="button" onClick={handleLogout} className={rowCls}>
          <ArrowRightStartOnRectangleIcon aria-hidden="true" className="size-5 flex-none text-gray-500 dark:text-gray-400" />
          Log out
        </button>
      </div>
    </div>
  );
}

// Desktop: the user's name in the header opens the menu
export default function UserMenu({ user }) {
  const { count } = useCart();

  return (
    <Popover className="relative">
      <PopoverButton className="flex items-center gap-x-2 rounded-md text-sm/6 font-semibold text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-white">
        <UserCircleIcon aria-hidden="true" className="size-6" />
        {user.firstname}
        {count > 0 && (
          <span className="rounded-full bg-indigo-600 px-1.5 text-xs font-semibold text-white">
            {count}
            <span className="sr-only"> items in cart</span>
          </span>
        )}
        <ChevronDownIcon aria-hidden="true" className="size-5 flex-none text-gray-400 dark:text-gray-500" />
      </PopoverButton>

      <PopoverPanel
        transition
        className="absolute right-0 z-10 mt-3 w-72 overflow-hidden rounded-2xl bg-white shadow-lg outline-1 outline-gray-900/5 transition data-closed:translate-y-1 data-closed:opacity-0 data-enter:duration-200 data-enter:ease-out data-leave:duration-150 data-leave:ease-in dark:bg-gray-800 dark:shadow-none dark:-outline-offset-1 dark:outline-white/10"
      >
        {({ close }) => <UserMenuContent user={user} onNavigate={close} />}
      </PopoverPanel>
    </Popover>
  );
}
