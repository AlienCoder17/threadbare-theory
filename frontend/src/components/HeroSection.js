import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-end lg:items-center overflow-hidden" data-testid="hero-section">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1509631179647-0177331693ae?w=1600&h=1000&fit=crop&q=80"
          alt="Fashion editorial"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/30" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-12 pb-16 lg:pb-0 pt-32 lg:pt-0 w-full">
        <div className="max-w-2xl">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="label-style text-[#D4AF37] mb-6"
          >
            New Collection 2026
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-4xl sm:text-5xl lg:text-7xl font-light tracking-tighter leading-[0.95] mb-6"
            style={{ fontFamily: "'Cormorant Garamond', serif" }}
          >
            Where Thread
            <br />
            Meets <span className="text-gold-gradient font-semibold">Theory</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="text-base text-white/60 max-w-md mb-10 leading-relaxed"
          >
            Curated collections that blur the line between art and fashion.
            Each piece tells a story of intentional design.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="flex flex-wrap gap-4"
          >
            <Link
              to="/shop"
              className="inline-flex items-center gap-3 px-8 py-3.5 bg-[#D4AF37] text-black text-sm tracking-[0.15em] uppercase hover:bg-[#F3E5AB] transition-colors"
              data-testid="hero-shop-button"
            >
              Explore Collection <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/style"
              className="inline-flex items-center gap-3 px-8 py-3.5 border border-[#D4AF37]/50 text-[#D4AF37] text-sm tracking-[0.15em] uppercase hover:bg-[#D4AF37]/10 transition-colors"
              data-testid="hero-style-button"
            >
              Style Lab
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
