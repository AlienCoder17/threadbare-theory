import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export function ProductCard({ product, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.05 }}
      data-testid={`product-card-${product.product_id}`}
    >
      <Link to={`/product/${product.product_id}`} className="group block">
        <div className="product-image-wrapper aspect-[3/4] bg-[#0a0a0a] mb-4">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
        <div className="space-y-1">
          <p className="label-style text-white/40">{product.category}</p>
          <h3
            className="text-lg font-light text-white group-hover:text-[#D4AF37] transition-colors"
            style={{ fontFamily: "'Cormorant Garamond', serif" }}
          >
            {product.name}
          </h3>
          <p className="text-sm text-[#D4AF37]">${product.price.toFixed(2)}</p>
        </div>
      </Link>
    </motion.div>
  );
}
