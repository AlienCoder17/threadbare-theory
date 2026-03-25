import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Check, ShoppingBag, Sparkles } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function StyleCustomizerPage() {
  const { addItem } = useCart();
  const [outfits, setOutfits] = useState([]);
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  const [outfitDetail, setOutfitDetail] = useState(null);
  const [selectedAccessories, setSelectedAccessories] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/outfits`)
      .then(r => r.json())
      .then(data => {
        setOutfits(Array.isArray(data) ? data : []);
        if (data.length > 0) setSelectedOutfit(data[0].outfit_id);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedOutfit) return;
    fetch(`${API}/outfits/${selectedOutfit}`)
      .then(r => r.json())
      .then(data => {
        setOutfitDetail(data);
        setSelectedAccessories(new Set());
      })
      .catch(() => {});
  }, [selectedOutfit]);

  const toggleAccessory = (productId) => {
    setSelectedAccessories(prev => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const addAllToCart = () => {
    if (!outfitDetail) return;
    outfitDetail.base_products?.forEach(p => addItem(p));
    outfitDetail.accessory_products
      ?.filter(p => selectedAccessories.has(p.product_id))
      .forEach(p => addItem(p));
    toast.success("Complete look added to cart");
  };

  const totalPrice = () => {
    if (!outfitDetail) return 0;
    let total = outfitDetail.base_products?.reduce((s, p) => s + p.price, 0) || 0;
    outfitDetail.accessory_products
      ?.filter(p => selectedAccessories.has(p.product_id))
      .forEach(p => { total += p.price; });
    return total;
  };

  return (
    <div className="pt-24 lg:pt-32 pb-20 px-6 lg:px-12 max-w-[1400px] mx-auto" data-testid="style-customizer-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8 lg:mb-12"
      >
        <div className="flex items-center gap-3 mb-3">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <p className="label-style text-[#D4AF37]">Style Lab</p>
        </div>
        <h1
          className="text-4xl sm:text-5xl lg:text-6xl font-light tracking-tighter"
          style={{ fontFamily: "'Cormorant Garamond', serif" }}
        >
          Build Your Look
        </h1>
        <p className="text-white/50 mt-4 max-w-xl">
          Select a curated outfit, then add accessories to complete your style.
        </p>
      </motion.div>

      {/* Outfit selector tabs */}
      {outfits.length > 1 && (
        <div className="flex gap-4 mb-8" data-testid="outfit-selector">
          {outfits.map(o => (
            <button
              key={o.outfit_id}
              onClick={() => setSelectedOutfit(o.outfit_id)}
              className={`px-6 py-2.5 text-sm tracking-[0.1em] uppercase border transition-colors ${
                selectedOutfit === o.outfit_id
                  ? "border-[#D4AF37] text-[#D4AF37] bg-[#D4AF37]/10"
                  : "border-white/10 text-white/50 hover:border-white/30"
              }`}
              data-testid={`outfit-tab-${o.outfit_id}`}
            >
              {o.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
          <div className="aspect-[3/4] bg-white/5 animate-pulse" />
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-white/5 animate-pulse" />
            ))}
          </div>
        </div>
      ) : !outfitDetail ? (
        <div className="text-center py-20">
          <p className="text-white/40">No curated outfits available yet. Check back soon.</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
          {/* Left: Outfit image + base items */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="aspect-[3/4] bg-[#0a0a0a] overflow-hidden mb-6"
              data-testid="outfit-main-image"
            >
              <img
                src={outfitDetail.image_url}
                alt={outfitDetail.name}
                className="w-full h-full object-cover"
              />
            </motion.div>

            <h2
              className="text-2xl font-light tracking-tight mb-2"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              {outfitDetail.name}
            </h2>
            <p className="text-sm text-white/50 mb-6">{outfitDetail.description}</p>

            {/* Base items */}
            <div className="space-y-3" data-testid="base-items">
              <p className="label-style text-white/40 mb-2">Base Look</p>
              {outfitDetail.base_products?.map(p => (
                <div key={p.product_id} className="flex items-center gap-4 p-3 bg-white/5 border border-white/10">
                  <div className="w-12 h-16 bg-[#0a0a0a] overflow-hidden flex-shrink-0">
                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{p.name}</p>
                    <p className="text-xs text-[#D4AF37]">${p.price.toFixed(2)}</p>
                  </div>
                  <Check className="w-4 h-4 text-[#D4AF37] flex-shrink-0" />
                </div>
              ))}
            </div>
          </div>

          {/* Right: Accessories + Summary */}
          <div>
            <p className="label-style text-[#D4AF37] mb-4">Add Accessories</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8" data-testid="accessory-grid">
              {outfitDetail.accessory_products?.map(p => {
                const isSelected = selectedAccessories.has(p.product_id);
                return (
                  <motion.button
                    key={p.product_id}
                    onClick={() => toggleAccessory(p.product_id)}
                    whileTap={{ scale: 0.98 }}
                    className={`relative text-left p-4 border transition-all ${
                      isSelected
                        ? "border-[#D4AF37] bg-[#D4AF37]/5 gold-glow"
                        : "border-white/10 hover:border-white/20 bg-white/[0.02]"
                    }`}
                    data-testid={`accessory-${p.product_id}`}
                  >
                    <div className="aspect-square bg-[#0a0a0a] overflow-hidden mb-3">
                      <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-sm text-white mb-1">{p.name}</p>
                    <p className="text-xs text-[#D4AF37]">${p.price.toFixed(2)}</p>
                    <div className={`absolute top-3 right-3 w-6 h-6 flex items-center justify-center border transition-colors ${
                      isSelected ? "bg-[#D4AF37] border-[#D4AF37] text-black" : "border-white/20 text-transparent"
                    }`}>
                      {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-white/30" />}
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Summary */}
            <div className="glass-panel p-6" data-testid="outfit-summary">
              <p className="label-style text-white/40 mb-4">Your Complete Look</p>
              <div className="space-y-2 mb-4">
                {outfitDetail.base_products?.map(p => (
                  <div key={p.product_id} className="flex justify-between text-sm">
                    <span className="text-white/70">{p.name}</span>
                    <span className="text-white/50">${p.price.toFixed(2)}</span>
                  </div>
                ))}
                {outfitDetail.accessory_products
                  ?.filter(p => selectedAccessories.has(p.product_id))
                  .map(p => (
                    <div key={p.product_id} className="flex justify-between text-sm">
                      <span className="text-[#D4AF37]/80">{p.name}</span>
                      <span className="text-[#D4AF37]/60">${p.price.toFixed(2)}</span>
                    </div>
                  ))}
              </div>
              <div className="border-t border-white/10 pt-4 flex justify-between items-center mb-6">
                <span className="text-sm text-white/40 uppercase tracking-wider">Total</span>
                <span className="text-xl text-[#D4AF37]" data-testid="outfit-total">${totalPrice().toFixed(2)}</span>
              </div>
              <button
                onClick={addAllToCart}
                className="w-full px-8 py-4 bg-[#D4AF37] text-black text-sm tracking-[0.15em] uppercase flex items-center justify-center gap-3 hover:bg-[#F3E5AB] transition-colors"
                data-testid="add-look-to-cart"
              >
                <ShoppingBag className="w-4 h-4" /> Add Complete Look to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
