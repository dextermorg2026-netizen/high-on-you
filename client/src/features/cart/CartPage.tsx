import React from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, ArrowLeft, Minus, Plus, Trash2 } from "lucide-react";
import { sizedImage } from "../../lib/images";
import { formatPaise } from "../../lib/format";
import { useCartStore } from "./cartStore";

export const CartPage: React.FC = () => {
  const { items, totalItems, subtotalPaise, updateQty, removeItem } = useCartStore();
  const count = totalItems();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl sm:text-5xl font-display text-text">Your Cart</h1>
        <span className="text-sm text-muted">{count} {count === 1 ? "item" : "items"}</span>
      </div>

      {count === 0 ? (
        <div className="rounded-3xl border border-border bg-surface/50 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-pink/20 text-pink-deep mx-auto flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-display text-text">Your cart is empty</h2>
            <p className="text-sm text-muted">Discover one-of-a-kind original paintings in the shop.</p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-pink-deep text-white text-sm font-medium hover:bg-pink-deep/90 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Explore Artwork</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-border bg-white divide-y divide-border">
            {items.map(({ product, qty }) => (
              <div key={product.id} className="py-4 flex items-center gap-4">
                <img
                  src={sizedImage(product.images[0]?.url ?? "", 200)}
                  alt={product.images[0]?.alt ?? ""}
                  className="w-16 h-20 rounded-lg object-cover bg-surface"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <Link to={`/shop/${product.slug}`} className="block font-display font-medium text-text truncate">
                    {product.title}
                  </Link>
                  <p className="text-sm font-medium text-text">{formatPaise(product.price * qty)}</p>
                  {product.stock > 1 && (
                    <div className="inline-flex items-center rounded-full border border-border">
                      <button
                        type="button"
                        aria-label={`Fewer ${product.title}`}
                        disabled={qty <= 1}
                        onClick={() => updateQty(product.id, qty - 1)}
                        className="touch-target inline-flex items-center justify-center disabled:opacity-40"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-6 text-center text-sm">{qty}</span>
                      <button
                        type="button"
                        aria-label={`More ${product.title}`}
                        disabled={qty >= product.stock}
                        onClick={() => updateQty(product.id, qty + 1)}
                        className="touch-target inline-flex items-center justify-center disabled:opacity-40"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(product.id)}
                  aria-label={`Remove ${product.title}`}
                  className="touch-target inline-flex items-center justify-center text-muted hover:text-danger"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-2xl bg-surface border border-border space-y-4">
            <div className="flex justify-between items-center text-lg font-display">
              <span>Subtotal:</span>
              <span className="font-semibold text-text">{formatPaise(subtotalPaise())}</span>
            </div>
            <p className="text-xs text-muted">Shipping is calculated at checkout.</p>
            <Link
              to="/checkout"
              className="w-full inline-flex items-center justify-center py-3.5 rounded-full bg-pink-deep text-white font-medium hover:bg-pink-deep/90 transition-all"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
