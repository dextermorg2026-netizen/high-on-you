import React from "react";
import { Link } from "react-router-dom";
import type { OrderStatus } from "@art-store/shared";

const LABELS: Record<OrderStatus, string> = {
  pending_payment: "Payment pending",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export function statusLabel(status: string): string {
  return LABELS[status as OrderStatus] ?? status;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export const StatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const colour =
    status === "cancelled" || status === "refunded"
      ? "bg-danger/10 text-danger"
      : status === "pending_payment"
        ? "bg-pink/30 text-text"
        : "bg-success/10 text-success";
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${colour}`}>
      {statusLabel(status)}
    </span>
  );
};

export const SignInPrompt: React.FC<{ text?: string }> = ({ text = "Sign in to see your orders." }) => (
  <div className="rounded-2xl border border-border bg-surface p-10 text-center space-y-4">
    <p className="text-sm text-muted">{text}</p>
    <Link to="/account" className="inline-block px-6 py-3 rounded-full bg-pink-deep text-white text-sm font-medium">
      Go to sign in
    </Link>
  </div>
);
