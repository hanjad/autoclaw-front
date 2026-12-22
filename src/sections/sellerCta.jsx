import { Link } from "react-router-dom";
import useAuthUser from "../useAuthUser";

// Shown to signed-out visitors only, because registration is closed to signed-in users
const SellerCta = () => {
    const user = useAuthUser();
    if (user) return null;

    return (
        <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl bg-indigo-50 p-8 text-left sm:flex-row sm:items-center dark:bg-indigo-500/10">
            <div>
                <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
                    Sell your parts on Autoclaw
                </h2>
                <p className="mt-2 text-gray-600 dark:text-gray-400">
                    Open a shop, get verified and list your stock.
                </p>
            </div>
            <Link to="/register?role=vendor" className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500">
                Create a vendor account
            </Link>
        </section>
    );
};

export default SellerCta;