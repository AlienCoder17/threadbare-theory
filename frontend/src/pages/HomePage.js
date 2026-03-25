import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { HeroSection } from "@/components/HeroSection";
import { ProductCard } from "@/components/ProductCard";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function HomePage() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    fetch(`${API}/products?featured=true`)
      .then(r => r.json())
      .then(data => setFeatured(Array.isArray(data) ? data.slice(0, 4) : []))
      .catch(() => {});
  }, []);

  return (
    <div data-testid="home-page">
      <HeroSection />

      {/* Featured Products */}
      <section className="py-20 lg:py-32 px-6 lg:px-12 max-w-[1400px] mx-auto" data-testid="featured-section">
        <div className="flex items-end justify-between mb-12 lg:mb-16">
          <div>
            <p className="label-style text-[#D4AF37] mb-3">Curated Selection</p>
            <h2
              className="text-3xl sm:text-4xl lg:text-5xl font-light tracking-tight"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              Featured Pieces
            </h2>
          </div>
          <Link
            to="/shop"
            className="hidden sm:inline-flex items-center gap-2 text-sm tracking-[0.15em] uppercase text-[#D4AF37] hover:text-[#F3E5AB] transition-colors"
            data-testid="view-all-link"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {featured.map((product, i) => (
            <ProductCard key={product.product_id} product={product} index={i} />
          ))}
        </div>

        <Link
          to="/shop"
          className="sm:hidden inline-flex items-center gap-2 mt-8 text-sm tracking-[0.15em] uppercase text-[#D4AF37]"
        >
          View All <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Category Grid */}
      <section className="py-16 lg:py-24 px-6 lg:px-12 max-w-[1400px] mx-auto" data-testid="categories-section">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {[
            { label: "Men", href: "/shop/men", img: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=800&h=600&fit=crop" },
            { label: "Women", href: "/shop/women", img: "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=800&h=600&fit=crop" },
            { label: "Accessories", href: "/shop/accessories", img: "https://images.unsplash.com/photo-1702721024359-fddf593fef3f?w=800&h=600&fit=crop" },
            { label: "Shoes", href: "/shop/shoes", img: "https://images.pexels.com/photos/175689/pexels-photo-175689.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop" },
          ].map((cat, i) => (
            <motion.div
              key={cat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
            >
              <Link
                to={cat.href}
                className="group relative block aspect-[4/3] overflow-hidden"
                data-testid={`category-card-${cat.label.toLowerCase()}`}
              >
                <img
                  src={cat.img}
                  alt={cat.label}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/90 via-[#050505]/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8 flex items-end justify-between">
                  <h3
                    className="text-2xl lg:text-3xl font-light tracking-tight text-white"
                    style={{ fontFamily: "'Cormorant Garamond', serif" }}
                  >
                    {cat.label}
                  </h3>
                  <ArrowUpRight className="w-5 h-5 text-[#D4AF37] opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Style Lab CTA */}
      <section className="py-20 lg:py-32 px-6 lg:px-12" data-testid="style-lab-cta">
        <div className="max-w-[1400px] mx-auto glass-panel p-8 lg:p-16">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            <div>
              <p className="label-style text-[#D4AF37] mb-4">Interactive Experience</p>
              <h2
                className="text-3xl sm:text-4xl lg:text-5xl font-light tracking-tight mb-6"
                style={{ fontFamily: "'Cormorant Garamond', serif" }}
              >
                Build Your
                <br />
                <span className="text-gold-gradient">Perfect Look</span>
              </h2>
              <p className="text-white/60 mb-8 max-w-md leading-relaxed">
                Our Style Lab lets you compose complete outfits, mix accessories,
                and discover combinations you never imagined.
              </p>
              <Link
                to="/style"
                className="inline-flex items-center gap-3 px-8 py-3.5 bg-[#D4AF37] text-black text-sm tracking-[0.15em] uppercase hover:bg-[#F3E5AB] transition-colors"
                data-testid="style-lab-cta-button"
              >
                Enter Style Lab <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="aspect-[4/3] overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1767381819098-4beaccc15a63?w=800&h=600&fit=crop&q=80"
                alt="Style Lab preview"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-12 lg:py-16 px-6 lg:px-12" data-testid="footer">
        <div className="max-w-[1400px] mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <div>
              <h4 className="label-style text-white/40 mb-4">Shop</h4>
              <div className="flex flex-col gap-2">
                <Link to="/shop/men" className="text-sm text-white/60 hover:text-[#D4AF37] transition-colors">Men</Link>
                <Link to="/shop/women" className="text-sm text-white/60 hover:text-[#D4AF37] transition-colors">Women</Link>
                <Link to="/shop/accessories" className="text-sm text-white/60 hover:text-[#D4AF37] transition-colors">Accessories</Link>
                <Link to="/shop/shoes" className="text-sm text-white/60 hover:text-[#D4AF37] transition-colors">Shoes</Link>
              </div>
            </div>
            <div>
              <h4 className="label-style text-white/40 mb-4">Company</h4>
              <div className="flex flex-col gap-2">
                <span className="text-sm text-white/60">About</span>
                <span className="text-sm text-white/60">Sustainability</span>
                <span className="text-sm text-white/60">Careers</span>
              </div>
            </div>
            <div>
              <h4 className="label-style text-white/40 mb-4">Support</h4>
              <div className="flex flex-col gap-2">
                <span className="text-sm text-white/60">Contact</span>
                <span className="text-sm text-white/60">Shipping</span>
                <span className="text-sm text-white/60">Returns</span>
              </div>
            </div>
            <div>
              <h4 className="label-style text-white/40 mb-4">Legal</h4>
              <div className="flex flex-col gap-2">
                <span className="text-sm text-white/60">Privacy</span>
                <span className="text-sm text-white/60">Terms</span>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p
              className="text-sm text-white/30 tracking-[0.2em] uppercase"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              Threadbare Theory
            </p>
            <p className="text-xs text-white/20">2026 All rights reserved</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
