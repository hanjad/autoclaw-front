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
        <section className="mt-12">
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">
                Shop by category
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {categories.map((name) => (
                    <CategoryCard key={name} name={name} />
                ))}
            </div>
        </section>
    );
};

export default Category;