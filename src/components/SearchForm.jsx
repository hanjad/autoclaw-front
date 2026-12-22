import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import { useNavigate } from "react-router-dom";

// Sends the shopper to the catalogue with their search filled in
const SearchForm = ({ id, large = false, className = "" }) => {
    const navigate = useNavigate();

    const submit = (e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("q").trim();
        navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
    };

    return (
        <form role="search" onSubmit={submit} className={`flex gap-2 ${className}`}>
            <label htmlFor={id} className="sr-only">
                Search parts and brands
            </label>
            <div className="relative min-w-0 flex-1">
                <MagnifyingGlassIcon
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-gray-400"
                />
                <input
                    id={id}
                    name="q"
                    type="search"
                    placeholder="Part or brand"
                    className={`w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white ${large ? "py-3 text-base" : "py-2 text-sm"}`}
                />
            </div>
            {large && (
                <button
                    type="submit"
                    className="rounded-lg bg-indigo-600 px-6 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                    Search
                </button>
            )}
        </form>
    );
};

export default SearchForm;