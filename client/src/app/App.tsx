import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Navbar } from "../components/Navbar";
import { BottomTabBar } from "../components/BottomTabBar";
import { HomePage } from "../features/catalog/HomePage";
import { ShopPage } from "../features/catalog/ShopPage";
import { ProductPage } from "../features/catalog/ProductPage";
import { CommissionPage } from "../features/commissions/CommissionPage";
import { CommissionDetailPage } from "../features/commissions/CommissionDetailPage";
import { CartPage } from "../features/cart/CartPage";
import { CheckoutPage } from "../features/checkout/CheckoutPage";
import { OrdersPage } from "../features/orders/OrdersPage";
import { OrderPage } from "../features/orders/OrderPage";
import { AccountPage } from "../features/auth/AccountPage";
import { AdminDashboard } from "../features/admin/AdminDashboard";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-bg text-text">
          {/* Header Navigation */}
          <Navbar />

          {/* Main Content Area */}
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/shop/:slug" element={<ProductPage />} />
              <Route path="/commissions/new" element={<CommissionPage />} />
              <Route path="/commissions/:id" element={<CommissionDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:id" element={<OrderPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/admin/*" element={<AdminDashboard />} />
            </Routes>
          </main>

          {/* Footer (Desktop & Tablet) */}
          <footer className="border-t border-border bg-surface/80 py-8 px-4 sm:px-6 lg:px-8 text-xs text-muted mb-16 md:mb-0">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="font-serif font-semibold text-text text-sm">Vybhavi Art</span>
                <span>•</span>
                <span>Bengaluru, India</span>
              </div>
              <div className="flex items-center gap-6">
                <a
                  href="https://instagram.com/artsyvybhs"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-text transition-colors"
                >
                  @artsyvybhs
                </a>
                <a
                  href="https://instagram.com/viby.art"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-text transition-colors"
                >
                  @viby.art
                </a>
                <a href="#privacy" className="hover:text-text transition-colors">
                  Privacy Policy
                </a>
                <a href="#terms" className="hover:text-text transition-colors">
                  Terms of Service
                </a>
              </div>
              <div>© {new Date().getFullYear()} Vybhavi Art. All rights reserved.</div>
            </div>
          </footer>

          {/* Mobile Bottom Navigation */}
          <BottomTabBar />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
