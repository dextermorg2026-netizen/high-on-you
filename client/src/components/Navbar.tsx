import React from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, Search, Sparkles, User } from "lucide-react";
import { useCartStore } from "../features/cart/cartStore";

export const Navbar: React.FC = () => {
  const totalItems = useCartStore((s) => s.totalItems());

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-border transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2 group">
          <span className="w-8 h-8 rounded-full bg-pink/40 border border-pink-deep/30 flex items-center justify-center text-pink-deep font-serif text-lg">
            V
          </span>
          <div className="flex flex-col">
            <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-text">
              Vybhavi
            </span>
            <span className="text-[10px] tracking-widest uppercase text-muted -mt-1 font-sans">
              Art & Craft
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-text/80">
          <Link to="/" className="hover:text-pink-deep transition-colors">
            Home
          </Link>
          <Link to="/shop" className="hover:text-pink-deep transition-colors">
            Shop Paintings
          </Link>
          <Link
            to="/commissions/new"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pink/30 text-text hover:bg-pink/50 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-pink-deep" />
            <span>Custom Commission</span>
          </Link>
          <Link to="/orders" className="hover:text-pink-deep transition-colors">
            My Orders
          </Link>
        </nav>

        {/* Actions (Search, Cart) */}
        <div className="flex items-center gap-2">
          <Link
            to="/shop?search"
            aria-label="Search artwork"
            className="touch-target p-2 text-muted hover:text-text rounded-full hover:bg-surface transition-colors flex items-center justify-center"
          >
            <Search className="w-5 h-5" />
          </Link>

          <Link
            to="/account"
            aria-label="Account"
            className="touch-target hidden md:flex p-2 text-muted hover:text-text rounded-full hover:bg-surface transition-colors items-center justify-center"
          >
            <User className="w-5 h-5" />
          </Link>

          <Link
            to="/cart"
            aria-label="View shopping cart"
            className="touch-target relative p-2 text-text hover:text-pink-deep rounded-full hover:bg-surface transition-colors flex items-center justify-center"
          >
            <ShoppingBag className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-pink-deep text-white text-[10px] font-bold flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
};
