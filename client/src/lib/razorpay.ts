import type { Order } from "@art-store/shared";

const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

export interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  order_id: string;
  amount: number;
  currency: "INR";
  name: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
  theme: { color: string };
  timeout?: number; // seconds
  handler: (response: RazorpaySuccess) => void;
  modal: { ondismiss: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

let loading: Promise<void> | null = null;

/** Loaded on demand, so browsing pages do not pay for it. */
function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null; // allow another attempt
      script.remove();
      reject(new Error("Could not load the payment window. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Opens Razorpay Checkout. Resolves to null if the customer closes it without paying. */
export async function openRazorpay(order: Order, email?: string): Promise<RazorpaySuccess | null> {
  const key = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;
  const razorpayOrderId = order.payment.razorpayOrderId;
  if (!key || !razorpayOrderId) throw new Error("Online payments are not available right now.");
  await loadScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("Could not load the payment window. Please try again.");

  const secondsLeft = order.reservedUntil
    ? Math.floor((Date.parse(order.reservedUntil) - Date.now()) / 1000)
    : undefined;

  return new Promise((resolve) => {
    new Razorpay({
      key,
      order_id: razorpayOrderId,
      amount: order.total,
      currency: "INR",
      name: "Vybhavi Art",
      description: `Order ${order.orderNumber}`,
      prefill: {
        name: order.shippingAddress.name,
        email,
        contact: `+91${order.shippingAddress.phone.replace(/\D/g, "").slice(-10)}`,
      },
      theme: { color: "#E58FB0" },
      // Close the window when the reservation ends, so nobody pays for a released artwork.
      timeout: secondsLeft === undefined ? undefined : Math.max(secondsLeft, 1),
      handler: resolve,
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}
