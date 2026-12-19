import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Product } from "@art-store/shared";

export interface CartItem {
  product: Product;
  qty: number;
}

interface CartState {
  items: CartItem[];
  addItem: (product: Product, qty?: number) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  totalItems: () => number;
  subtotalPaise: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (product, qty = 1) => {
        set((state) => {
          const existing = state.items.find((i) => i.product.id === product.id);
          if (existing) {
            // For one-off originals with stock 1, do not exceed available stock
            const maxStock = product.stock || 1;
            const newQty = Math.min(existing.qty + qty, maxStock);
            return {
              items: state.items.map((i) =>
                i.product.id === product.id ? { ...i, qty: newQty } : i
              ),
            };
          }
          return { items: [...state.items, { product, qty }] };
        });
      },
      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((i) => i.product.id !== productId),
        }));
      },
      updateQty: (productId, qty) => {
        set((state) => {
          if (qty <= 0) {
            return { items: state.items.filter((i) => i.product.id !== productId) };
          }
          return {
            items: state.items.map((i) =>
              i.product.id === productId ? { ...i, qty } : i
            ),
          };
        });
      },
      clearCart: () => set({ items: [] }),
      totalItems: () => {
        return get().items.reduce((acc, item) => acc + item.qty, 0);
      },
      subtotalPaise: () => {
        return get().items.reduce((acc, item) => acc + item.product.price * item.qty, 0);
      },
    }),
    {
      name: "vybhavi_art_cart",
    }
  )
);
