import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ProductCard } from "@/components/ProductCard";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "men", label: "Men" },
  { key: "women", label: "Women" },
  { key: "accessories", label: "Accessories" },
  { key: "shoes", label: "Shoes" },
];

export default function ShopPage() {
  const { category } = useParams();
  const [activeCategory, setActiveCategory] = useState(category || "all");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const normalizedCategory = (category || "all").toLowerCase();
    const isKnownCategory = CATEGORIES.some(c => c.key === normalizedCategory);
    setActiveCategory(isKnownCategory ? normalizedCategory : "all");
  }, [category]);

  useEffect(() => {
    setLoading(true);
    const url = activeCategory === "all"
      ? `${API}/products`
      : `${API}/products?category=${activeCategory}`;
    fetch(url)
      .then(r => r.json())
      .then(data => {
        const incoming = Array.isArray(data) ? data : [];
        const filtered = activeCategory === "all"
          ? incoming
          : incoming.filter(p => (p?.category || "").toLowerCase() === activeCategory);
        setProducts(filtered);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [activeCategory]);

  return (
    <div className="pt-24 lg:pt-32 pb-20 px-6 lg:px-12 max-w-[1400px] mx-auto" data-testid="shop-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-12 lg:mb-16"
      >
        <p className="label-style text-[#D4AF37] mb-3">Collections</p>
        <h1
          className="text-4xl sm:text-5xl lg:text-6xl font-light tracking-tighter"
          style={{ fontFamily: "'Cormorant Garamond', serif" }}
        >
          {activeCategory === "all" ? "Shop All" : CATEGORIES.find(c => c.key === activeCategory)?.label || "Shop"}
        </h1>
      </motion.div>

      {/* Category tabs - minimalist underline style */}
      <div className="flex gap-6 lg:gap-8 mb-12 border-b border-white/10 overflow-x-auto pb-px" data-testid="category-tabs">
        {CATEGORIES.map(cat => (
          <button
            key={cat.key}
            onClick={() => setActiveCategory(cat.key)}
            className={`pb-3 text-sm tracking-[0.15em] uppercase whitespace-nowrap transition-colors relative ${
              activeCategory === cat.key
                ? "text-[#D4AF37]"
                : "text-white/40 hover:text-white/70"
            }`}
            data-testid={`tab-${cat.key}`}
          >
            {cat.label}
            {activeCategory === cat.key && (
              <motion.div
                layoutId="activeTab"
                className="absolute bottom-0 left-0 right-0 h-px bg-[#D4AF37]"
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Product grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="space-y-4 animate-pulse">
              <div className="aspect-[3/4] bg-white/5" />
              <div className="h-3 bg-white/5 w-1/3" />
              <div className="h-4 bg-white/5 w-2/3" />
              <div className="h-3 bg-white/5 w-1/4" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-white/40 text-lg">No products found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10" data-testid="product-grid">
          {products.map((product, i) => (
            <ProductCard key={product.product_id} product={product} index={i} />
          ))}
        </div>
      )}

      {/* Product count */}
      {!loading && products.length > 0 && (
        <p className="text-sm text-white/30 mt-12">{products.length} product{products.length !== 1 ? "s" : ""}</p>
      )}
    </div>
  );
}
