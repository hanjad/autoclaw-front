import { useCallback, useEffect, useMemo, useState } from "react";
import { CartContext } from "./cartContext";

const KEY = "autoclaw_cart";

const read = () => {
  try {
    const value = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

// Cart kept in the browser. Prices are only a snapshot: the server must re-check them when orders exist.
export default function CartProvider({ children }) {
  const [items, setItems] = useState(read);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // storage full or blocked: the cart just won't survive a reload
    }
  }, [items]);

  // Keep several open tabs in sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY) setItems(read());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addItem = useCallback((product, quantity = 1) => {
    const stock = Math.max(Number(product.stock) || 0, 0);
    if (stock === 0) return;

    setItems((current) => {
      const existing = current.find((i) => i.id === product.id);

      if (existing) {
        return current.map((i) =>
          i.id === product.id
            ? {
                ...i,
                price: product.selling_price,
                stock,
                quantity: Math.min(i.quantity + quantity, stock),
              }
            : i,
        );
      }

      return [
        ...current,
        {
          id: product.id,
          name: product.name,
          brand: product.brand,
          image: product.product_image,
          merchant: product.merchant,
          price: product.selling_price,
          stock,
          quantity: Math.min(quantity, stock),
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((id, quantity) => {
    setItems((current) =>
      current.map((i) =>
        i.id === id
          ? { ...i, quantity: Math.min(Math.max(quantity, 1), i.stock) }
          : i,
      ),
    );
  }, []);

  const removeItem = useCallback((id) => {
    setItems((current) => current.filter((i) => i.id !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const clearIfUnchanged = useCallback((expectedItems) => {
    setItems((current) =>
      JSON.stringify(current) === JSON.stringify(expectedItems) ? [] : current,
    );
  }, []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
      addItem,
      setQuantity,
      removeItem,
      clear,
      clearIfUnchanged,
    }),
    [items, addItem, setQuantity, removeItem, clear, clearIfUnchanged],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
