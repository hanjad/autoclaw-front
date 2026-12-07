import { useEffect, useState } from "react";
import CategoryCard from "../components/CategoryCard";
import api from "../api";

const Category = () => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api
      .get("/api/products/categories")
      .then((res) =>
        setCategories(Array.isArray(res.data?.categories) ? res.data.categories : []),
      )
      .catch((err) => console.error("Could not load categories", err));
  }, []);

  if (categories.length === 0) return null;

  return (
    <section className="space-y-8 mt-5">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
          Categories
        </h1>
        <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400 sm:text-base">
          Explore Products by Categories.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5 ">
        {categories.map((name) => (
          <CategoryCard
            className="skill-item text-center p-4 rounded-lg bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white cursor-pointer transition duration-200 hover:scale-105 hover:border-indigo-500 hover:ring-1 hover:ring-indigo-200 dark:hover:border-indigo-400 dark:hover:ring-indigo-500"
            key={name}
            name={name}
          />
        ))}
      </div>
    </section>
  );
};

export default Category;
