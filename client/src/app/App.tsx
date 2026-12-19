import React, { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Link, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Navbar } from "../components/Navbar";
import { BottomTabBar } from "../components/BottomTabBar";
import { PageErrorBoundary } from "../components/PageErrorBoundary";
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
const AboutPage = lazy(() => import("../features/info/InfoPages").then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import("../features/info/InfoPages").then((m) => ({ default: m.ContactPage })));
const DeliveryReturnsPage = lazy(() => import("../features/info/InfoPages").then((m) => ({ default: m.DeliveryReturnsPage })));
const PrivacyPage = lazy(() => import("../features/info/InfoPages").then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import("../features/info/InfoPages").then((m) => ({ default: m.TermsPage })));

const TITLES: Array<[string, string]> = [
  ["/shop", "Shop"],
  ["/commissions/new", "Custom artwork"],
  ["/commissions", "Your custom artwork"],
  ["/cart", "Your cart"],
  ["/checkout", "Checkout"],
  ["/orders", "My orders"],
  ["/account", "Account"],
  ["/about", "About"],
  ["/contact", "Contact"],
  ["/delivery-returns", "Delivery & Returns"],
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms of Service"],
  ["/admin", "Dashboard"],
];

/** Sets the tab title and starts each new page at the top. */
const PageChange: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const title = TITLES.find(([prefix]) => pathname.startsWith(prefix))?.[1];
    document.title = title ? `${title} | vybs.studio` : "vybs.studio | Original paintings and custom artwork";
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const NotFoundPage: React.FC = () => (
  <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
    <h1 className="text-2xl font-display text-text">We could not find that page</h1>
    <p className="text-sm text-muted">The link may be old or mistyped.</p>
    <Link to="/shop" className="inline-block px-6 py-3 rounded-full bg-pink-deep text-white text-sm font-medium">
      Explore artwork
    </Link>
  </div>
);

const Pages: React.FC = () => {
  const { pathname } = useLocation();
  return (
    <PageErrorBoundary path={pathname}>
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
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/delivery-returns" element={<DeliveryReturnsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </PageErrorBoundary>
  );
};

const footerLink = "touch-target inline-flex items-center hover:text-sun transition-colors";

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
            <Pages />
          </main>

          <footer className="bg-text text-white pt-14 pb-40 md:pb-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="space-y-2">
                <p className="font-display font-extrabold text-5xl sm:text-7xl tracking-tight">vybs.studio</p>
                <p className="text-white/80">Made by hand in Hyderabad, India</p>
              </div>
              <div className="flex flex-wrap gap-x-6 font-semibold">
                <a href="https://instagram.com/artsyvybhs" target="_blank" rel="noreferrer" className={footerLink}>
                  @artsyvybhs
                </a>
                <a href="https://instagram.com/viby.art" target="_blank" rel="noreferrer" className={footerLink}>
                  @viby.art
                </a>
                <Link to="/about" className={footerLink}>
                  About
                </Link>
                <Link to="/contact" className={footerLink}>
                  Contact
                </Link>
                <Link to="/delivery-returns" className={footerLink}>
                  Delivery & Returns
                </Link>
                <Link to="/privacy" className={footerLink}>
                  Privacy Policy
                </Link>
                <Link to="/terms" className={footerLink}>
                  Terms of Service
                </Link>
              </div>
              <p className="text-sm text-white/80">© {new Date().getFullYear()} vybs.studio. All rights reserved.</p>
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
