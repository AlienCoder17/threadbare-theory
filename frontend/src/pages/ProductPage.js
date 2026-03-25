import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ShoppingBag, Check } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ProductPage() {
  const { productId } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    fetch(`${API}/products/${productId}`)
      .then(r => r.json())
      .then(data => {
        setProduct(data);
        if (data.sizes?.length) setSelectedSize(data.sizes[0]);
        if (data.colors?.length) setSelectedColor(data.colors[0]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [productId]);

  const handleAddToCart = () => {
    if (!product) return;
    addItem(product, 1, selectedSize, selectedColor);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (loading) {
    return (
      <div className="pt-24 lg:pt-32 pb-20 px-6 lg:px-12 max-w-[1400px] mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
          <div className="aspect-[3/4] bg-white/5 animate-pulse" />
          <div className="space-y-6 pt-8">
            <div className="h-4 bg-white/5 w-1/4" />
            <div className="h-8 bg-white/5 w-3/4" />
            <div className="h-4 bg-white/5 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-24 lg:pt-32 pb-20 px-6 lg:px-12 text-center">
        <p className="text-white/40 text-lg mb-4">Product not found</p>
        <Link to="/shop" className="text-[#D4AF37] hover:underline">Back to Shop</Link>
      </div>
    );
  }

  return (
    <div className="pt-24 lg:pt-32 pb-20 px-6 lg:px-12 max-w-[1400px] mx-auto" data-testid="product-page">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm text-white/40 hover:text-[#D4AF37] transition-colors mb-8"
        data-testid="back-to-shop"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Shop
      </Link>

      <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
        {/* Image */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="aspect-[3/4] bg-[#0a0a0a] overflow-hidden"
          data-testid="product-image-container"
        >
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </motion.div>

        {/* Details */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="pt-4 lg:pt-8"
        >
          <p className="label-style text-[#D4AF37] mb-3">{product.category}</p>
          <h1
            className="text-3xl sm:text-4xl lg:text-5xl font-light tracking-tight mb-4"
            style={{ fontFamily: "'Cormorant Garamond', serif" }}
            data-testid="product-name"
          >
            {product.name}
          </h1>
          <p className="text-2xl text-[#D4AF37] mb-6" data-testid="product-price">
            ${product.price.toFixed(2)}
          </p>
          <p className="text-white/60 leading-relaxed mb-8 max-w-lg" data-testid="product-description">
            {product.description}
          </p>

          {/* Sizes */}
          {product.sizes?.length > 0 && (
            <div className="mb-6">
              <p className="label-style text-white/40 mb-3">Size</p>
              <div className="flex flex-wrap gap-2" data-testid="size-selector">
                {product.sizes.map(size => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 text-sm border transition-colors ${
                      selectedSize === size
                        ? "border-[#D4AF37] text-[#D4AF37] bg-[#D4AF37]/10"
                        : "border-white/10 text-white/60 hover:border-white/30"
                    }`}
                    data-testid={`size-${size}`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colors */}
          {product.colors?.length > 0 && (
            <div className="mb-8">
              <p className="label-style text-white/40 mb-3">Color</p>
              <div className="flex flex-wrap gap-2" data-testid="color-selector">
                {product.colors.map(color => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`px-4 py-2 text-sm border transition-colors ${
                      selectedColor === color
                        ? "border-[#D4AF37] text-[#D4AF37] bg-[#D4AF37]/10"
                        : "border-white/10 text-white/60 hover:border-white/30"
                    }`}
                    data-testid={`color-${color}`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Add to cart */}
          <button
            onClick={handleAddToCart}
            disabled={added}
            className={`w-full sm:w-auto px-12 py-4 text-sm tracking-[0.15em] uppercase flex items-center justify-center gap-3 transition-colors ${
              added
                ? "bg-green-600/20 border border-green-500/50 text-green-400"
                : "bg-[#D4AF37] text-black hover:bg-[#F3E5AB]"
            }`}
            data-testid="add-to-cart-button"
          >
            {added ? (
              <>
                <Check className="w-4 h-4" /> Added to Cart
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" /> Add to Cart
              </>
            )}
          </button>

          {/* Stock indicator */}
          <p className={`mt-4 text-xs ${product.in_stock ? "text-green-500/60" : "text-red-500/60"}`}>
            {product.in_stock ? "In Stock" : "Out of Stock"}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
