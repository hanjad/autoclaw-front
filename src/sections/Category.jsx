import { useEffect, useRef, useState } from "react";
import CategoryCard from "../components/CategoryCard";
import api from "../api";

const Category = () => {
    const [categories, setCategories] = useState([]);

    const row = useRef(null);
    const drag = useRef({ down: false, moved: false, x: 0, left: 0 });

    // Touch screens swipe natively; these handlers add click-and-drag for a mouse
    const onPointerDown = (e) => {
        drag.current.moved = false;
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        drag.current = { down: true, moved: false, x: e.clientX, left: row.current.scrollLeft };
    };

    const onPointerMove = (e) => {
        const d = drag.current;
        if (!d.down) return;
        if (e.buttons === 0) {
            d.down = false;
            return;
        }
        const distance = e.clientX - d.x;
        if (!d.moved && Math.abs(distance) < 5) return; // a small wobble is still a click
        if (!d.moved) row.current.setPointerCapture(e.pointerId);
        d.moved = true;
        row.current.scrollLeft = d.left - distance;
    };

    const stopDrag = () => {
        drag.current.down = false;
    };

    // Letting go after a drag must not open the category underneath
    const onClickCapture = (e) => {
        if (drag.current.moved && e.detail !== 0) {
            e.preventDefault();
            e.stopPropagation();
        }
    };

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
            <div
                ref={row}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
                onClickCapture={onClickCapture}
                onDragStart={(e) => e.preventDefault()}
                className="mt-3 flex cursor-grab select-none gap-3 overflow-x-auto p-1 [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
            >
                {categories.map((name) => (
                    <CategoryCard key={name} name={name} />
                ))}
            </div>
        </section>
    );
};

export default Category;