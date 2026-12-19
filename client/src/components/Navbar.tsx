import React from "react";
import { Link, NavLink } from "react-router-dom";
import { ShoppingBag, Search, User } from "lucide-react";
import { useCartStore } from "../features/cart/cartStore";

const LINKS = [
  { to: "/shop", label: "Shop" },
  { to: "/commissions/new", label: "Custom artwork" },
  { to: "/orders", label: "My orders" },
];

const iconClass =
  "touch-target items-center justify-center rounded-full text-text hover:bg-pink/40 hover:text-pink-deep transition-colors";

export const Navbar: React.FC = () => {
  const totalItems = useCartStore((s) => s.totalItems());

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" aria-label="vybs.studio, home" className="touch-target flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="w-9 h-9" />
          <span className="font-display text-2xl font-extrabold tracking-tight text-text">
            vybs<span className="text-pink-deep">.studio</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden md:flex items-center gap-1 font-semibold">
          {LINKS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `touch-target inline-flex items-center px-4 rounded-full transition-colors ${
                  isActive ? "bg-text text-white" : "text-text hover:bg-pink/40"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center">
          <Link to="/shop?search" aria-label="Search artwork" className={`inline-flex ${iconClass}`}>
            <Search className="w-5 h-5" />
          </Link>
          <Link to="/account" aria-label="Account" className={`hidden md:inline-flex ${iconClass}`}>
            <User className="w-5 h-5" />
          </Link>
          <Link
            to="/cart"
            aria-label={`Cart, ${totalItems} ${totalItems === 1 ? "item" : "items"}`}
            className={`relative inline-flex ${iconClass}`}
          >
            <ShoppingBag className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 rounded-full bg-pink-deep text-white text-xs font-bold flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
};
