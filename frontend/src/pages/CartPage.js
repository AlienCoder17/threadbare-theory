import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Trash2, Plus, Minus, ArrowLeft, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

export default function CartPage() {
  const { items, total, itemCount, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();

  return (
    <div className="pt-24 lg:pt-32 pb-20 px-6 lg:px-12 max-w-[1400px] mx-auto" data-testid="cart-page">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-sm text-white/40 hover:text-[#D4AF37] transition-colors mb-8"
          data-testid="continue-shopping-link"
        >
          <ArrowLeft className="w-4 h-4" /> Continue Shopping
        </Link>

        <h1
          className="text-4xl sm:text-5xl lg:text-6xl font-light tracking-tighter mb-4"
          style={{ fontFamily: "'Cormorant Garamond', serif" }}
        >
          Your Cart
        </h1>
        <p className="text-white/40 mb-12">
          {itemCount === 0 ? "Your cart is empty" : `${itemCount} item${itemCount !== 1 ? "s" : ""}`}
        </p>
      </motion.div>

      {items.length === 0 ? (
        <div className="text-center py-20">
          <ShoppingBag className="w-12 h-12 text-white/10 mx-auto mb-6" />
          <p className="text-white/40 mb-6">Nothing in your cart yet.</p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-3 px-8 py-3.5 bg-[#D4AF37] text-black text-sm tracking-[0.15em] uppercase hover:bg-[#F3E5AB] transition-colors"
            data-testid="start-shopping-button"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-12 lg:gap-16">
          {/* Cart items */}
          <div className="lg:col-span-2 space-y-0" data-testid="cart-items-list">
            {items.map((item, i) => (
              <motion.div
                key={`${item.product_id}-${item.size}-${item.color}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className="flex gap-6 py-6 border-b border-white/10"
                data-testid={`cart-item-${item.product_id}`}
              >
                <Link to={`/product/${item.product_id}`} className="w-24 h-32 bg-[#0a0a0a] overflow-hidden flex-shrink-0">
                  <img
                    src={item.product?.image_url}
                    alt={item.product?.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base text-white mb-1" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                    {item.product?.name || "Product"}
                  </h3>
                  <p className="text-sm text-[#D4AF37] mb-2">${(item.product?.price || 0).toFixed(2)}</p>
                  {(item.size || item.color) && (
                    <p className="text-xs text-white/40 mb-3">
                      {item.size && `Size: ${item.size}`}
                      {item.size && item.color && " / "}
                      {item.color && `Color: ${item.color}`}
                    </p>
                  )}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                      className="w-8 h-8 border border-white/10 flex items-center justify-center text-white/60 hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                      data-testid={`quantity-decrease-${item.product_id}`}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm text-white w-6 text-center" data-testid={`quantity-value-${item.product_id}`}>
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                      className="w-8 h-8 border border-white/10 flex items-center justify-center text-white/60 hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                      data-testid={`quantity-increase-${item.product_id}`}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button
                    onClick={() => removeItem(item.product_id)}
                    className="text-white/30 hover:text-red-400 transition-colors"
                    data-testid={`remove-item-${item.product_id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <p className="text-sm text-white/70">
                    ${((item.product?.price || 0) * item.quantity).toFixed(2)}
                  </p>
                </div>
              </motion.div>
            ))}

            <button
              onClick={clearCart}
              className="mt-4 text-sm text-white/30 hover:text-red-400 transition-colors"
              data-testid="clear-cart-button"
            >
              Clear Cart
            </button>
          </div>

          {/* Order summary */}
          <div className="lg:sticky lg:top-28 lg:self-start" data-testid="order-summary">
            <div className="glass-panel p-6 lg:p-8">
              <h2
                className="text-xl font-light tracking-tight mb-6"
                style={{ fontFamily: "'Cormorant Garamond', serif" }}
              >
                Order Summary
              </h2>
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Subtotal</span>
                  <span className="text-white">${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-white/50">Shipping</span>
                  <span className="text-white/40">Calculated at checkout</span>
                </div>
              </div>
              <div className="border-t border-white/10 pt-4 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-sm uppercase tracking-wider text-white/40">Total</span>
                  <span className="text-2xl text-[#D4AF37]" data-testid="cart-total">${total.toFixed(2)}</span>
                </div>
              </div>

              {user ? (
                <button
                  className="w-full px-8 py-4 bg-[#D4AF37] text-black text-sm tracking-[0.15em] uppercase hover:bg-[#F3E5AB] transition-colors"
                  data-testid="checkout-button"
                  onClick={() => {
                    // Checkout placeholder - to be implemented
                    alert("Checkout coming soon! This is a skeleton ready for payment integration.");
                  }}
                >
                  Proceed to Checkout
                </button>
              ) : (
                <Link
                  to="/auth"
                  className="w-full px-8 py-4 bg-[#D4AF37] text-black text-sm tracking-[0.15em] uppercase hover:bg-[#F3E5AB] transition-colors flex items-center justify-center"
                  data-testid="login-to-checkout-button"
                >
                  Sign In to Checkout
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
