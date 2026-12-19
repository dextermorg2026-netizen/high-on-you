import React, { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Link, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Navbar } from "../components/Navbar";
import { BottomTabBar } from "../components/BottomTabBar";
import { HomePage } from "../features/catalog/HomePage";

// Loaded when first visited, so shoppers do not download the admin or checkout code.
const ShopPage = lazy(() => import("../features/catalog/ShopPage").then((m) => ({ default: m.ShopPage })));
const ProductPage = lazy(() => import("../features/catalog/ProductPage").then((m) => ({ default: m.ProductPage })));
const CommissionPage = lazy(() => import("../features/commissions/CommissionPage").then((m) => ({ default: m.CommissionPage })));
const CommissionDetailPage = lazy(() => import("../features/commissions/CommissionDetailPage").then((m) => ({ default: m.CommissionDetailPage })));
const CartPage = lazy(() => import("../features/cart/CartPage").then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import("../features/checkout/CheckoutPage").then((m) => ({ default: m.CheckoutPage })));
const OrdersPage = lazy(() => import("../features/orders/OrdersPage").then((m) => ({ default: m.OrdersPage })));
const OrderPage = lazy(() => import("../features/orders/OrderPage").then((m) => ({ default: m.OrderPage })));
const AccountPage = lazy(() => import("../features/auth/AccountPage").then((m) => ({ default: m.AccountPage })));
const AdminDashboard = lazy(() => import("../features/admin/AdminDashboard").then((m) => ({ default: m.AdminDashboard })));

const TITLES: Array<[string, string]> = [
  ["/shop", "Shop"],
  ["/commissions/new", "Custom artwork"],
  ["/commissions", "Your custom artwork"],
  ["/cart", "Your cart"],
  ["/checkout", "Checkout"],
  ["/orders", "My orders"],
  ["/account", "Account"],
  ["/admin", "Dashboard"],
];

/** Sets the tab title and starts each new page at the top. */
const PageChange: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const title = TITLES.find(([prefix]) => pathname.startsWith(prefix))?.[1];
    document.title = title ? `${title} | Vybhavi Art` : "Vybhavi Art | Original paintings and custom artwork";
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const NotFoundPage: React.FC = () => (
  <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
    <h1 className="text-2xl font-serif text-text">We could not find that page</h1>
    <p className="text-sm text-muted">The link may be old or mistyped.</p>
    <Link to="/shop" className="inline-block px-6 py-3 rounded-full bg-pink-deep text-white text-sm font-medium">
      Explore artwork
    </Link>
  </div>
);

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
        <PageChange />
        <div className="min-h-screen flex flex-col bg-bg text-text">
          {/* Header Navigation */}
          <Navbar />

          {/* Main Content Area */}
          <main className="flex-1">
            <Suspense fallback={<p className="py-20 text-center text-sm text-muted">Loading...</p>}>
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
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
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
