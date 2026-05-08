import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, User, Search, Menu, X, ChevronDown, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

const categories = [
  { label: "Men", href: "/shop/men" },
  { label: "Women", href: "/shop/women" },
  { label: "Accessories", href: "/shop/accessories" },
  { label: "Shoes", href: "/shop/shoes" },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-dark" data-testid="navbar">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Left nav */}
          <nav className="hidden lg:flex items-center gap-8">
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1 text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37] transition-colors cursor-pointer" data-testid="shop-dropdown-trigger">
                Shop <ChevronDown className="w-3.5 h-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-[#0a0a0a] border-[#D4AF37]/20 min-w-[180px]" data-testid="shop-dropdown-menu">
                <DropdownMenuItem onClick={() => navigate("/shop")} className="text-white/80 hover:text-[#D4AF37] focus:text-[#D4AF37] focus:bg-white/5 cursor-pointer" data-testid="shop-all-link">
                  All Collections
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                {categories.map(c => (
                  <DropdownMenuItem key={c.href} onClick={() => navigate(c.href)} className="text-white/80 hover:text-[#D4AF37] focus:text-[#D4AF37] focus:bg-white/5 cursor-pointer" data-testid={`shop-${c.label.toLowerCase()}-link`}>
                    {c.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Link to="/style" className="text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37] transition-colors" data-testid="style-nav-link">
              Style Lab
            </Link>
            {user?.role === "admin" && (
              <Link to="/admin" className="text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37] transition-colors">
                Admin
              </Link>
            )}
          </nav>

          {/* Center logo */}
          <Link to="/" className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0" data-testid="logo-link">
            <h1 className="text-xl lg:text-2xl font-light tracking-[0.3em] uppercase text-gold-gradient" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
              Threadbare Theory
            </h1>
          </Link>

          {/* Right nav */}
          <div className="hidden lg:flex items-center gap-6">
            <Link to="/cart" className="relative group" data-testid="cart-nav-link">
              <ShoppingBag className="w-5 h-5 text-white/80 group-hover:text-[#D4AF37] transition-colors" />
              {itemCount > 0 && (
                <Badge className="absolute -top-2 -right-2 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-[#D4AF37] text-black rounded-full" data-testid="cart-badge">
                  {itemCount}
                </Badge>
              )}
            </Link>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 text-white/80 hover:text-[#D4AF37] transition-colors cursor-pointer" data-testid="user-menu-trigger">
                  <User className="w-5 h-5" />
                  <span className="text-sm tracking-wide">{user.name?.split(" ")[0]}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-[#0a0a0a] border-[#D4AF37]/20" data-testid="user-dropdown-menu">
                  <DropdownMenuItem className="text-white/60 focus:bg-transparent cursor-default">
                    {user.email}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem onClick={logout} className="text-white/80 hover:text-[#D4AF37] focus:text-[#D4AF37] focus:bg-white/5 cursor-pointer" data-testid="logout-button">
                    <LogOut className="w-4 h-4 mr-2" /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/auth" className="text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37] transition-colors" data-testid="auth-nav-link">
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile controls */}
          <div className="flex lg:hidden items-center gap-4">
            <Link to="/cart" className="relative" data-testid="mobile-cart-link">
              <ShoppingBag className="w-5 h-5 text-white/80" />
              {itemCount > 0 && (
                <Badge className="absolute -top-2 -right-2 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-[#D4AF37] text-black rounded-full">
                  {itemCount}
                </Badge>
              )}
            </Link>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger data-testid="mobile-menu-trigger">
                <Menu className="w-6 h-6 text-white/80" />
              </SheetTrigger>
              <SheetContent side="right" className="bg-[#050505] border-l border-[#D4AF37]/20 w-[300px]" data-testid="mobile-menu">
                <SheetHeader>
                  <SheetTitle className="text-gold-gradient text-lg tracking-[0.2em] uppercase" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                    Menu
                  </SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-4 mt-8">
                  <Link to="/shop" onClick={() => setMobileOpen(false)} className="text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37] py-2" data-testid="mobile-shop-link">
                    Shop All
                  </Link>
                  {categories.map(c => (
                    <Link key={c.href} to={c.href} onClick={() => setMobileOpen(false)} className="text-sm tracking-[0.15em] uppercase text-white/60 hover:text-[#D4AF37] py-2 pl-4" data-testid={`mobile-${c.label.toLowerCase()}-link`}>
                      {c.label}
                    </Link>
                  ))}
                  <Link to="/style" onClick={() => setMobileOpen(false)} className="text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37] py-2" data-testid="mobile-style-link">
                    Style Lab
                  </Link>
                  {user?.role === "admin" && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)} className="text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37] py-2">
                      Admin
                    </Link>
                  )}
                  <div className="border-t border-white/10 pt-4 mt-2">
                    {user ? (
                      <>
                        <p className="text-sm text-white/60 mb-3">{user.email}</p>
                        <button onClick={() => { logout(); setMobileOpen(false); }} className="text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37]" data-testid="mobile-logout-button">
                          Sign Out
                        </button>
                      </>
                    ) : (
                      <Link to="/auth" onClick={() => setMobileOpen(false)} className="text-sm tracking-[0.15em] uppercase text-white/80 hover:text-[#D4AF37]" data-testid="mobile-auth-link">
                        Sign In
                      </Link>
                    )}
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
