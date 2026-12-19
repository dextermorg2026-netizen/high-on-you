import React, { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import type { Order } from "@art-store/shared";
import { useAuthStore } from "../../lib/auth";
import { OrderTotals } from "../checkout/OrderTotals";
import { useCancelOrder, useOrder, usePayOrder } from "./api";
import { formatDate, StatusBadge, statusLabel } from "./orderStatus";
import { SignInPrompt } from "../../components/SignIn";

export const OrderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  // True once the payment window reported success, while the server waits for Razorpay to confirm.
  const [paymentReturned, setPaymentReturned] = useState(
    Boolean((location.state as { paymentReturned?: boolean } | null)?.paymentReturned)
  );
  const { data: order, isLoading, isError } = useOrder(id, paymentReturned);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <Link to="/orders" className="inline-flex items-center gap-2 text-sm font-medium text-pink-deep">
        <ArrowLeft className="w-4 h-4" /> My orders
      </Link>

      {!user && <SignInPrompt />}
      {isLoading && <p className="text-sm text-muted">Loading order...</p>}
      {isError && !order && <p className="text-sm text-danger">We could not find this order.</p>}

      {order && (
        <>
          <header className="space-y-2">
            <h1 className="text-3xl sm:text-5xl font-display text-text">
              {order.status === "confirmed" ? order.commissionId ? "Thank you! We have your payment" : "Thank you! Your order is confirmed" : `Order ${order.orderNumber}`}
            </h1>
            <p className="text-sm text-muted">
              {order.orderNumber} · {formatDate(order.createdAt)}
            </p>
            <StatusBadge status={order.status} />
            {order.commissionId && (
              <Link to={`/commissions/${order.commissionId}`} className="block text-sm font-medium text-pink-deep">
                View your custom artwork
              </Link>
            )}
          </header>

          {order.status === "pending_payment" && (
            <PendingPayment order={order} waiting={paymentReturned} onReturned={() => setPaymentReturned(true)} />
          )}

          {order.status === "cancelled" && order.payment.status === "paid" && (
            <p className="p-4 rounded-2xl border border-border bg-surface text-sm text-text">
              This order was cancelled after you paid, so your money is due back to you. Please contact us if you
              have not heard from us.
            </p>
          )}

          {order.tracking && (
            <section className="p-5 rounded-2xl border border-border bg-white text-sm space-y-1">
              <h2 className="font-display text-lg text-text">Tracking</h2>
              <p className="text-muted">
                {order.tracking.courier}: {order.tracking.trackingId}
              </p>
              {order.tracking.url?.startsWith("https://") && (
                <a
                  href={order.tracking.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block font-medium text-pink-deep underline"
                >
                  Track package
                </a>
              )}
            </section>
          )}

          <section className="p-5 rounded-2xl border border-border bg-white">
            <OrderTotals {...order} />
          </section>

          <section className="grid sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <h2 className="font-display text-lg text-text">Delivering to</h2>
              <p className="text-text">{order.shippingAddress.name}</p>
              <p className="text-muted">
                {[
                  order.shippingAddress.line1,
                  order.shippingAddress.line2,
                  order.shippingAddress.city,
                  `${order.shippingAddress.state} ${order.shippingAddress.pincode}`,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg text-text">Progress</h2>
              <ol className="space-y-1">
                {order.statusHistory.map((h, i) => (
                  <li key={i} className="flex justify-between gap-4">
                    <span className="text-text">{statusLabel(h.status)}</span>
                    <span className="text-muted">{formatDate(h.at)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

const PendingPayment: React.FC<{ order: Order; waiting: boolean; onReturned: () => void }> = ({
  order,
  waiting,
  onReturned,
}) => {
  const pay = usePayOrder();
  const cancel = useCancelOrder();
  const expired = order.reservedUntil ? Date.parse(order.reservedUntil) <= Date.now() : false;

  if (waiting) {
    return (
      <p role="status" className="p-4 rounded-2xl border border-border bg-surface text-sm text-text">
        We are confirming your payment with Razorpay. This page updates by itself. If money has left your account,
        please do not pay again.
      </p>
    );
  }
  if (expired) {
    return (
      <p className="p-4 rounded-2xl border border-border bg-surface text-sm text-text">
        The time to pay for this order has run out. If the artwork is still available, you can order it again from
        the shop. For custom artwork, start the payment again from its page.
      </p>
    );
  }

  const error = pay.error ?? cancel.error;
  return (
    <div className="p-5 rounded-2xl border border-border bg-surface space-y-4">
      <p className="text-sm text-text">
        Your artwork is reserved until{" "}
        {order.reservedUntil &&
          new Date(order.reservedUntil).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
        . Complete the payment to confirm your order.
      </p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error.message}
        </p>
      )}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          type="button"
          disabled={pay.isPending || cancel.isPending}
          onClick={() =>
            pay.mutate(order, {
              onSuccess: (result) => {
                if (result) onReturned();
              },
            })
          }
          className="touch-target flex-1 py-3 rounded-full bg-pink-deep text-white font-medium disabled:opacity-50"
        >
          {pay.isPending ? "Please wait..." : "Complete payment"}
        </button>
        <button
          type="button"
          disabled={pay.isPending || cancel.isPending}
          onClick={() => cancel.mutate(order.id)}
          className="touch-target px-6 rounded-full border border-border bg-white text-text font-medium disabled:opacity-50"
        >
          Cancel order
        </button>
      </div>
    </div>
  );
};
