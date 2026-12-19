import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { PaymentMethod } from "@art-store/shared";
import { ApiError } from "../../lib/apiClient";
import { SignInOptions } from "../../components/SignIn";
import { useAuthStore } from "../../lib/auth";
import { formatPaise } from "../../lib/format";
import { useCartStore } from "../cart/cartStore";
import { useCreateOrder, usePayOrder, useProfile, useQuote, useSettings } from "../orders/api";
import { AddressBook } from "./AddressBook";
import { OrderTotals } from "./OrderTotals";

/** Names the artworks the server says cannot be bought. */
function unavailableTitles(error: unknown, titles: Map<string, string>): string[] {
  if (!(error instanceof ApiError) || error.code !== "ITEMS_UNAVAILABLE" || !Array.isArray(error.details)) return [];
  return (error.details as Array<{ productId: string; title?: string }>).map(
    (d) => d.title ?? titles.get(d.productId) ?? "An artwork"
  );
}

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const cart = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const { data: settings } = useSettings();
  const { data: profile } = useProfile();
  const [chosenAddress, setChosenAddress] = useState<string>();
  const [method, setMethod] = useState<PaymentMethod>("razorpay");

  const lines = useMemo(() => cart.map((i) => ({ productId: i.product.id, qty: i.qty })), [cart]);
  const quote = useQuote(lines, method);
  const createOrder = useCreateOrder();
  const pay = usePayOrder();
  const busy = createOrder.isPending || pay.isPending || createOrder.isSuccess;

  // Fall back to the default address, also when the chosen one has been deleted.
  const addresses = profile?.addresses ?? [];
  const addressId =
    addresses.find((a) => a.id === chosenAddress)?.id ?? addresses.find((a) => a.isDefault)?.id;

  const placeOrder = async () => {
    if (!addressId) return;
    let order;
    try {
      order = await createOrder.mutateAsync({ items: lines, addressId, paymentMethod: method });
    } catch {
      quote.refetch(); // stock or prices may have changed; the error itself is shown below
      return;
    }
    // The order now holds the artworks, so empty the cart before paying: phones often close this
    // tab while a UPI app is open. An unfinished payment continues on the order page.
    clearCart();
    let paymentReturned = false;
    if (method === "razorpay") {
      try {
        paymentReturned = (await pay.mutateAsync(order)) !== null;
      } catch {
        // The payment window never opened. The order page offers another attempt.
      }
    }
    navigate(`/orders/${order.id}`, { replace: true, state: { paymentReturned } });
  };

  if (!user) {
    return (
      <Message title="Sign in to check out" text="We need an account to send you order updates.">
        <SignInOptions />
      </Message>
    );
  }

  if (cart.length === 0 && !busy) {
    return (
      <Message title="Your cart is empty" text="Add an artwork before checking out.">
        <Link to="/shop" className="inline-block px-6 py-3 rounded-full bg-pink-deep text-white font-medium">
          Explore artwork
        </Link>
      </Message>
    );
  }

  const error = quote.error ?? createOrder.error;
  const unavailable = unavailableTitles(error, new Map(cart.map((i) => [i.product.id, i.product.title])));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <h1 className="text-4xl sm:text-5xl font-display text-text">Checkout</h1>
      <div className="grid md:grid-cols-[1fr_20rem] gap-8 items-start">
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-lg font-display text-text">Delivery address</h2>
            <AddressBook selectedId={addressId} onSelect={setChosenAddress} />
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-display text-text">Payment</h2>
            <MethodOption
              label="Pay online"
              hint="UPI, cards or netbanking through Razorpay"
              checked={method === "razorpay"}
              onChange={() => setMethod("razorpay")}
            />
            {settings?.codEnabled && (
              <MethodOption
                label="Cash on delivery"
                hint={settings.codFee > 0 ? `${formatPaise(settings.codFee)} extra` : "Pay when it arrives"}
                checked={method === "cod"}
                onChange={() => setMethod("cod")}
              />
            )}
          </section>
        </div>

        <aside className="p-5 rounded-2xl bg-surface border border-border space-y-4">
          <h2 className="text-lg font-display text-text">Order summary</h2>
          {quote.isLoading && <p className="text-sm text-muted">Calculating your total...</p>}
          {quote.data && !quote.isError && <OrderTotals {...quote.data} />}

          {error && (
            <div role="alert" className="text-sm text-danger space-y-2">
              <p>{error.message}</p>
              {unavailable.length > 0 && (
                <ul className="list-disc pl-5">
                  {unavailable.map((title, i) => (
                    <li key={i}>{title}</li>
                  ))}
                </ul>
              )}
              <Link to="/cart" className="inline-block font-medium underline">
                Review your cart
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={placeOrder}
            disabled={busy || !addressId || !quote.data || quote.isError}
            className="touch-target w-full py-3.5 rounded-full bg-pink-deep text-white font-medium disabled:opacity-50"
          >
            {busy ? "Please wait..." : method === "cod" ? "Place order" : "Pay now"}
          </button>
          <p className="text-xs text-muted text-center">
            By ordering you agree to our{" "}
            <Link to="/terms" className="underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link to="/delivery-returns" className="underline">
              Delivery & Returns
            </Link>
            .
          </p>
          {!addressId && <p className="text-xs text-muted text-center">Add a delivery address to continue.</p>}
        </aside>
      </div>
    </div>
  );
};

const MethodOption: React.FC<{ label: string; hint: string; checked: boolean; onChange: () => void }> = ({
  label,
  hint,
  checked,
  onChange,
}) => (
  <label
    className={`flex items-start gap-3 p-4 rounded-2xl border bg-white text-sm ${
      checked ? "border-pink-deep" : "border-border"
    }`}
  >
    <input type="radio" name="method" checked={checked} onChange={onChange} className="mt-1 accent-pink-deep" />
    <span>
      <span className="font-medium text-text">{label}</span>
      <span className="block text-muted">{hint}</span>
    </span>
  </label>
);

const Message: React.FC<{ title: string; text: string; children: React.ReactNode }> = ({ title, text, children }) => (
  <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
    <h1 className="text-2xl font-display text-text">{title}</h1>
    <p className="text-sm text-muted">{text}</p>
    {children}
  </div>
);
