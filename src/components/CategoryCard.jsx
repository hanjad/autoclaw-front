import { Link } from "react-router-dom";

const CategoryCard = ({ name }) => (
    <Link
        to={`/products?category=${encodeURIComponent(name)}`}
        className="min-w-40 flex-none whitespace-nowrap rounded-lg border border-gray-300 bg-white px-4 py-5 text-center font-medium text-gray-900 hover:border-indigo-500 hover:text-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:hover:border-indigo-400 dark:hover:text-indigo-400"
    >
        {name}
    </Link>
);

export default CategoryCard;