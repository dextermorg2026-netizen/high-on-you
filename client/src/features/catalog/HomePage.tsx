import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, ShieldCheck, Truck, Heart } from "lucide-react";
import { useProducts } from "./api";
import { useSettings } from "../orders/api";
import { ProductCard } from "../../components/ProductCard";

export const HomePage: React.FC = () => {
  const { data, isLoading } = useProducts({ sort: "newest" });
  const { data: settings } = useSettings();
  const featured = data?.items.slice(0, 4) || [];

  return (
    <div className="pb-20 md:pb-12 space-y-12">
      {/* Announcement Bar */}
      {settings?.announcementBar && (
        <div className="bg-surface border-b border-border text-center py-2 px-4 text-xs font-medium text-muted">
          <span>{settings.announcementBar}</span>
        </div>
      )}

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-10">
        <div className="relative rounded-3xl bg-gradient-to-br from-surface via-white to-pink/10 border border-border p-6 sm:p-12 overflow-hidden shadow-subtle">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink/30 text-text text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5 text-pink-deep" />
              <span>Handcrafted with Love</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif text-text font-normal leading-[1.15]">
              Original Canvas Paintings & Bespoke Art.
            </h1>

            <p className="text-muted text-base sm:text-lg leading-relaxed">
              Explore one-of-a-kind originals and commissioned artwork created by independent artist{" "}
              <strong className="text-text font-medium">Vybhavi</strong>. Crafted to bring warmth,
              peace, and color into your home.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/shop"
                className="touch-target inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-pink-deep text-white font-medium hover:bg-pink-deep/90 active:scale-[0.98] transition-all shadow-subtle"
              >
                <span>Browse Available Artwork</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/commissions/new"
                className="touch-target inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white border border-border text-text font-medium hover:bg-surface active:scale-[0.98] transition-all"
              >
                <Sparkles className="w-4 h-4 text-pink-deep" />
                <span>Request Custom Piece</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-surface/60 border border-border/80 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink/20 flex items-center justify-center text-pink-deep">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-sm font-semibold text-text">100% Original Art</h2>
              <p className="text-xs text-muted">Directly from the artist&#39;s studio</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-surface/60 border border-border/80 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue/30 flex items-center justify-center text-blue-deep">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-sm font-semibold text-text">Safe &amp; Secure Shipping</h2>
              <p className="text-xs text-muted">Bubble-wrapped &amp; reinforced packaging</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-surface/60 border border-border/80 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink/20 flex items-center justify-center text-pink-deep">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-sm font-semibold text-text">Secure UPI &amp; Cards</h2>
              <p className="text-xs text-muted">Verified checkout powered by Razorpay</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Preview Stub */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif text-text">Curated Pieces</h2>
            <p className="text-sm text-muted mt-1">Ready to ship original paintings</p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-medium text-pink-deep hover:underline inline-flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] rounded-2xl bg-surface animate-pulse" />
            ))}
          </div>
        )}

        {!isLoading && featured.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-8 text-center space-y-3">
            <p className="text-muted text-sm">
              No artworks published yet. Vybhavi is curating the collection — check back soon.
            </p>
            <Link
              to="/shop"
              className="inline-block text-xs font-semibold px-4 py-2 rounded-full bg-white border border-border text-text shadow-subtle hover:bg-surface"
            >
              Explore Shop
            </Link>
          </div>
        )}

        {!isLoading && featured.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
