import React from "react";
import { NavLink } from "react-router-dom";
import { Home, Palette, Sparkles, Package, User } from "lucide-react";

export const BottomTabBar: React.FC = () => {
  const navItems = [
    { to: "/", label: "Home", icon: Home },
    { to: "/shop", label: "Shop", icon: Palette },
    { to: "/commissions/new", label: "Custom", icon: Sparkles, highlight: true },
    { to: "/orders", label: "Orders", icon: Package },
    { to: "/account", label: "Account", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-border px-2 py-1 safe-area-bottom"
    >
      <div className="flex items-center justify-around h-14">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 touch-target text-xs transition-colors ${
                  isActive ? "text-pink-deep font-semibold" : "text-muted hover:text-text"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`p-1 rounded-full ${
                      item.highlight && !isActive
                        ? "bg-pink/20 text-pink-deep"
                        : isActive
                        ? "bg-pink/30 text-pink-deep"
                        : ""
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] mt-0.5 tracking-tight">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
