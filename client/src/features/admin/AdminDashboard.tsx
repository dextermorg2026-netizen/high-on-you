import React, { useState } from "react";
import { Shield, Sparkles, ShoppingBag, Package, Lock } from "lucide-react";
import { useAuthStore } from "../../lib/auth";
import { ProductsManager } from "./ProductsManager";
import { CategoriesManager } from "./CategoriesManager";
import { CommissionsManager } from "./CommissionsManager";
import { SettingsManager } from "./SettingsManager";
import { useAdminCommissions } from "../commissions/api";
import { OrdersManager } from "./OrdersManager";
import { useAdminOrders, useAdminProducts } from "./api";

type Tab = "overview" | "orders" | "commissions" | "artworks" | "categories" | "settings";

export const AdminDashboard: React.FC = () => {
  const { user, signInDevAdmin } = useAuthStore();
  const [tab, setTab] = useState<Tab>("overview");

  if (!user || user.role !== "admin") {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-pink/20 text-pink-deep mx-auto flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-display text-text">Admin Access Required</h1>
        <p className="text-sm text-muted">Sign in with an admin account to manage the store.</p>
        <button
          onClick={signInDevAdmin}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-pink-deep text-white text-sm font-medium"
        >
          <Shield className="w-4 h-4" /> Dev Sign-In as Admin
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pink/20 text-pink-deep text-xs font-semibold">
            <Shield className="w-3 h-3" />
            <span>Artist Admin</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-display text-text">Dashboard</h1>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
        {([
          ["overview", "Overview"],
          ["orders", "Orders"],
          ["commissions", "Commissions"],
          ["artworks", "Artworks"],
          ["categories", "Categories"],
          ["settings", "Settings"],
        ] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={(e) => {
              setTab(key);
              // On phones the tabs scroll sideways; keep the chosen one in view.
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
            }}
            className={`touch-target flex-shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === key ? "border-pink-deep text-text" : "border-transparent text-muted hover:text-text"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && <OverviewTab />}
      {tab === "orders" && <OrdersManager />}
      {tab === "artworks" && <ProductsManager />}
      {tab === "commissions" && <CommissionsManager />}
      {tab === "categories" && <CategoriesManager />}
      {tab === "settings" && <SettingsManager />}
    </div>
  );
};

const OverviewTab: React.FC = () => {
  const { data: products } = useAdminProducts();
  const { data: toPack } = useAdminOrders("confirmed");
  const { data: refunds } = useAdminOrders("refund");
  const { data: requests } = useAdminCommissions("submitted");
  const newRequests = requests?.pages[0];
  const firstPage = toPack?.pages[0];
  const refundCount = refunds?.pages[0]?.items.length ?? 0;
  const activeCount = products?.items.filter((p) => p.status === "published").length ?? 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="p-5 rounded-2xl bg-surface border border-border">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted">Commissions to Quote</span>
          <Sparkles className="w-4 h-4 text-pink-deep" />
        </div>
        <p className="text-2xl font-display text-text mt-2 font-semibold">
          {newRequests ? `${newRequests.items.length}${newRequests.nextCursor ? "+" : ""}` : "—"}
        </p>
      </div>

      <div className="p-5 rounded-2xl bg-surface border border-border">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted">Orders to Pack</span>
          <ShoppingBag className="w-4 h-4 text-blue-deep" />
        </div>
        <p className="text-2xl font-display text-text mt-2 font-semibold">
          {firstPage ? `${firstPage.items.length}${firstPage.nextCursor ? "+" : ""}` : "—"}
        </p>
        {refundCount > 0 && (
          <p className="text-xs text-danger mt-1">Refunds needed: {refundCount}. See Orders.</p>
        )}
      </div>

      <div className="p-5 rounded-2xl bg-surface border border-border">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted">Active Artworks</span>
          <Package className="w-4 h-4 text-success" />
        </div>
        <p className="text-2xl font-display text-text mt-2 font-semibold">{activeCount}</p>
      </div>
    </div>
  );
};
