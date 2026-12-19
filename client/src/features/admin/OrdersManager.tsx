import React, { useState } from "react";
import { nextOrderStatuses } from "@art-store/shared";
import type { Order, OrderStatus } from "@art-store/shared";
import { formatPaise } from "../../lib/format";
import { OrderTotals } from "../checkout/OrderTotals";
import { formatDate, StatusBadge, statusLabel } from "../orders/orderStatus";
import { OrderFilter, useAdminOrders, useChangeOrderStatus, useShipOrder } from "./api";

const FILTERS: Array<[OrderFilter, string]> = [
  ["confirmed", "To pack"],
  ["packed", "Packed"],
  ["shipped", "Shipped"],
  ["delivered", "Delivered"],
  ["refund", "Refund needed"],
  ["pending_payment", "Payment pending"],
  ["cancelled", "Cancelled"],
  ["all", "All orders"],
];

const ACTIONS: Partial<Record<OrderStatus, string>> = {
  packed: "Mark as packed",
  delivered: "Mark as delivered",
  refunded: "Mark as refunded",
};

const buttonClass = "touch-target px-5 rounded-full text-sm font-medium disabled:opacity-50";

export const OrdersManager: React.FC = () => {
  const [filter, setFilter] = useState<OrderFilter>("confirmed");
  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useAdminOrders(filter);
  const orders = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-lg text-text">Orders</h2>
        <select
          aria-label="Show orders"
          value={filter}
          onChange={(e) => setFilter(e.target.value as OrderFilter)}
          className="touch-target text-sm border border-border rounded-full px-3 bg-white text-text"
        >
          {FILTERS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <p className="text-sm text-muted">Loading orders...</p>}
      {isError && <p className="text-sm text-danger">Could not load orders.</p>}
      {data && orders.length === 0 && (
        <p className="p-8 rounded-2xl border border-dashed border-border text-center text-sm text-muted">
          No orders here.
        </p>
      )}

      {orders.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}

      {hasNextPage && (
        <button
          type="button"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className={`${buttonClass} border border-border bg-white text-text`}
        >
          {isFetchingNextPage ? "Loading..." : "Load more"}
        </button>
      )}
    </div>
  );
};

const OrderCard: React.FC<{ order: Order }> = ({ order }) => {
  const change = useChangeOrderStatus();
  const [step, setStep] = useState<"ship" | "cancel" | null>(null);
  const next = nextOrderStatuses(order);
  const a = order.shippingAddress;
  const needsRefund = order.status === "cancelled" && order.payment.status === "paid";
  const payment =
    order.payment.method === "cod"
      ? `Cash on delivery, ${order.payment.status === "paid" ? "collected" : "not collected yet"}`
      : `Online, ${order.payment.status}`;

  return (
    <details className="rounded-2xl border border-border bg-white">
      <summary className="p-4 cursor-pointer space-y-1">
        <span className="font-medium text-text">{order.orderNumber}</span>
        <span className="float-right font-semibold text-text">{formatPaise(order.total)}</span>
        <span className="block text-sm text-muted">
          {a.name} · {formatDate(order.createdAt)}
        </span>
        <StatusBadge status={order.status} />
      </summary>

      <div className="px-4 pb-4 space-y-4 text-sm">
        <OrderTotals {...order} />
        <p className="text-muted">{payment}</p>

        <address className="not-italic text-text">
          <span className="font-medium">{a.name}</span>
          <span className="block">{[a.line1, a.line2].filter(Boolean).join(", ")}</span>
          <span className="block">
            {a.city}, {a.state} {a.pincode}
          </span>
          <a href={`tel:${a.phone}`} className="text-pink-deep underline">
            {a.phone}
          </a>
        </address>

        {order.tracking && (
          <p className="text-muted">
            {order.tracking.courier}: {order.tracking.trackingId}
          </p>
        )}

        <ol className="text-muted">
          {order.statusHistory.map((h, i) => (
            <li key={i}>
              {formatDate(h.at)}: {statusLabel(h.status)}
              {h.note && ` (${h.note})`}
            </li>
          ))}
        </ol>

        {needsRefund && (
          <p className="p-3 rounded-xl bg-danger/10 text-text">
            This customer paid but will not receive the order. Refund payment{" "}
            <span className="font-mono break-all">{order.payment.razorpayPaymentId}</span> in the Razorpay dashboard,
            then mark it as refunded here.
          </p>
        )}

        {change.isError && <p className="text-danger">{change.error.message}</p>}

        {step === null && next.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {next.map((status) => {
              const label = ACTIONS[status];
              return (
                label && (
                  <button
                    key={status}
                    type="button"
                    disabled={change.isPending}
                    onClick={() => change.mutate({ id: order.id, status })}
                    className={`${buttonClass} bg-pink-deep text-white`}
                  >
                    {label}
                  </button>
                )
              );
            })}
            {next.includes("shipped") && (
              <button
                type="button"
                onClick={() => setStep("ship")}
                className={`${buttonClass} border border-border text-text`}
              >
                Ship
              </button>
            )}
            {next.includes("cancelled") && (
              <button
                type="button"
                onClick={() => setStep("cancel")}
                className={`${buttonClass} border border-border text-danger`}
              >
                Cancel order
              </button>
            )}
          </div>
        )}

        {step === "ship" && <ShipForm orderId={order.id} onClose={() => setStep(null)} />}

        {step === "cancel" && (
          <div className="space-y-3">
            <p className="text-text">
              Cancel this order and put its artwork back on sale?
              {order.payment.status === "paid" && " You will also need to refund the customer."}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={change.isPending}
                onClick={() => change.mutate({ id: order.id, status: "cancelled", note: "Cancelled by the artist" })}
                className={`${buttonClass} bg-danger text-white`}
              >
                Yes, cancel it
              </button>
              <button
                type="button"
                onClick={() => setStep(null)}
                className={`${buttonClass} border border-border text-text`}
              >
                Keep order
              </button>
            </div>
          </div>
        )}
      </div>
    </details>
  );
};

const ShipForm: React.FC<{ orderId: string; onClose: () => void }> = ({ orderId, onClose }) => {
  const ship = useShipOrder();
  const [form, setForm] = useState({ courier: "", trackingId: "", url: "" });
  const inputClass = "mt-1 w-full px-3 py-2.5 rounded-lg border border-border text-base";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    ship.mutate({ id: orderId, courier: form.courier, trackingId: form.trackingId, url: form.url || undefined });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-text">
        Courier
        <input
          required
          minLength={2}
          value={form.courier}
          onChange={(e) => setForm({ ...form, courier: e.target.value })}
          className={inputClass}
        />
      </label>
      <label className="block text-text">
        Tracking number
        <input
          required
          minLength={2}
          value={form.trackingId}
          onChange={(e) => setForm({ ...form, trackingId: e.target.value })}
          className={inputClass}
        />
      </label>
      <label className="block text-text">
        Tracking link (optional)
        <input
          type="url"
          pattern="https://.*"
          title="A link starting with https://"
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          className={inputClass}
        />
      </label>
      {ship.isError && <p className="text-danger">{ship.error.message}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={ship.isPending} className={`${buttonClass} bg-pink-deep text-white`}>
          {ship.isPending ? "Saving..." : "Mark as shipped"}
        </button>
        <button type="button" onClick={onClose} className={`${buttonClass} border border-border text-text`}>
          Back
        </button>
      </div>
    </form>
  );
};
