import React from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, ArrowLeft } from "lucide-react";
import { useCartStore } from "./cartStore";

export const CartPage: React.FC = () => {
  const { items, totalItems, subtotalPaise } = useCartStore();
  const count = totalItems();
  const subtotalInr = (subtotalPaise() / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif text-text">Your Cart</h1>
        <span className="text-sm text-muted">{count} items</span>
      </div>

      {count === 0 ? (
        <div className="rounded-3xl border border-border bg-surface/50 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-pink/20 text-pink-deep mx-auto flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-serif text-text">Your cart is empty</h2>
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
              <div key={product.id} className="py-4 flex justify-between items-center">
                <div>
                  <h3 className="font-serif font-medium text-text">{product.title}</h3>
                  <p className="text-xs text-muted">Qty: {qty}</p>
                </div>
                <div className="font-medium text-text">
                  {((product.price * qty) / 100).toLocaleString("en-IN", {
                    style: "currency",
                    currency: "INR",
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-2xl bg-surface border border-border space-y-4">
            <div className="flex justify-between items-center text-lg font-serif">
              <span>Subtotal:</span>
              <span className="font-semibold text-text">{subtotalInr}</span>
            </div>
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
