import React from "react";
import { NavLink } from "react-router-dom";
import { Home, Palette, Brush, Package, User } from "lucide-react";

const TABS = [
  { to: "/", label: "Home", icon: Home },
  { to: "/shop", label: "Shop", icon: Palette },
  { to: "/commissions/new", label: "Custom", icon: Brush },
  { to: "/orders", label: "Orders", icon: Package },
  { to: "/account", label: "Account", icon: User },
];

export const BottomTabBar: React.FC = () => (
  <nav
    aria-label="Mobile navigation"
    className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white border-t border-border px-1 flex items-center"
  >
    {TABS.map(({ to, label, icon: Icon }) => (
      <NavLink
        key={to}
        to={to}
        className={({ isActive }) =>
          `touch-target flex-1 flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
            isActive ? "text-pink-deep" : "text-muted"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={`w-14 h-8 flex items-center justify-center rounded-full transition-colors ${
                isActive ? "bg-pink-deep text-white" : ""
              }`}
            >
              <Icon className="w-5 h-5" />
            </span>
            {label}
          </>
        )}
      </NavLink>
    ))}
  </nav>
);
