import React from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../lib/auth";
import { formatPaise } from "../../lib/format";
import { useOrders } from "./api";
import { formatDate, SignInPrompt, StatusBadge } from "./orderStatus";

export const OrdersPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const { data: orders, isLoading, isError } = useOrders();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <h1 className="text-3xl font-serif text-text">My Orders</h1>

      {!user && <SignInPrompt />}
      {isLoading && <p className="text-sm text-muted">Loading your orders...</p>}
      {isError && <p className="text-sm text-danger">Could not load your orders. Please try again shortly.</p>}

      {orders?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm space-y-3">
          <p className="text-muted">You have not ordered anything yet.</p>
          <Link to="/shop" className="inline-block font-medium text-pink-deep">
            Explore artwork
          </Link>
        </div>
      )}

      <ul className="space-y-3">
        {orders?.map((order) => (
          <li key={order.id}>
            <Link
              to={`/orders/${order.id}`}
              className="flex items-center gap-4 p-4 rounded-2xl border border-border bg-white hover:bg-surface"
            >
              {order.items[0]?.imageSnapshot && (
                <img src={order.items[0].imageSnapshot} alt="" className="w-14 h-16 rounded-lg object-cover" />
              )}
              <div className="flex-1 min-w-0 space-y-1">
                <p className="font-medium text-text truncate">{order.items.map((i) => i.titleSnapshot).join(", ")}</p>
                <p className="text-xs text-muted">
                  {order.orderNumber} · {formatDate(order.createdAt)}
                </p>
                <StatusBadge status={order.status} />
              </div>
              <span className="font-semibold text-text">{formatPaise(order.total)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};
