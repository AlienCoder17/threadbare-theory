import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const CartContext = createContext(null);

export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const { user, token } = useAuth();
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem("tt_cart");
    return saved ? JSON.parse(saved) : [];
  });
  const [total, setTotal] = useState(0);

  // Sync local cart to localStorage
  useEffect(() => {
    localStorage.setItem("tt_cart", JSON.stringify(items));
    const t = items.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0);
    setTotal(Math.round(t * 100) / 100);
  }, [items]);

  // Fetch server cart when user logs in
  const fetchServerCart = useCallback(async () => {
    if (!user) return;
    try {
      const headers = { credentials: "include" };
      if (token) headers.headers = { Authorization: `Bearer ${token}` };
      const res = await fetch(`${API}/cart`, { credentials: "include", headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (res.ok) {
        const data = await res.json();
        if (data.items?.length > 0) {
          setItems(data.items);
        }
      }
    } catch {}
  }, [user, token]);

  useEffect(() => {
    fetchServerCart();
  }, [fetchServerCart]);

  const addItem = useCallback(async (product, quantity = 1, size = null, color = null) => {
    // Add to local cart immediately
    setItems(prev => {
      const existing = prev.find(i => i.product_id === product.product_id && i.size === size && i.color === color);
      if (existing) {
        return prev.map(i =>
          i.product_id === product.product_id && i.size === size && i.color === color
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { product_id: product.product_id, quantity, size, color, product }];
    });

    toast.success(`${product.name} added to cart`);

    // Sync with server if logged in
    if (user && token) {
      try {
        await fetch(`${API}/cart/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          credentials: "include",
          body: JSON.stringify({ product_id: product.product_id, quantity, size, color }),
        });
      } catch {}
    }
  }, [user, token]);

  const updateQuantity = useCallback(async (productId, quantity) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems(prev => prev.map(i => i.product_id === productId ? { ...i, quantity } : i));
    if (user && token) {
      try {
        await fetch(`${API}/cart/update/${productId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          credentials: "include",
          body: JSON.stringify({ quantity }),
        });
      } catch {}
    }
  }, [user, token]);

  const removeItem = useCallback(async (productId) => {
    setItems(prev => prev.filter(i => i.product_id !== productId));
    toast.info("Item removed from cart");
    if (user && token) {
      try {
        await fetch(`${API}/cart/remove/${productId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
      } catch {}
    }
  }, [user, token]);

  const clearCart = useCallback(async () => {
    setItems([]);
    if (user && token) {
      try {
        await fetch(`${API}/cart/clear`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
      } catch {}
    }
  }, [user, token]);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, total, itemCount, addItem, updateQuantity, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}
