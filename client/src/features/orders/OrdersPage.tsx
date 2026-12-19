import React from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../lib/auth";
import { sizedImage } from "../../lib/images";
import { formatPaise } from "../../lib/format";
import { useCommissions } from "../commissions/api";
import { CommissionBadge } from "../commissions/shared";
import { useOrders } from "./api";
import { formatDate, StatusBadge } from "./orderStatus";
import { SignInPrompt } from "../../components/SignIn";

export const OrdersPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const { data: orders, isLoading, isError } = useOrders();
  const { data: commissions } = useCommissions();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <h1 className="text-4xl sm:text-5xl font-display text-text">My Orders</h1>

      {!user && <SignInPrompt />}
      {commissions && commissions.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-display text-text">Custom artwork</h2>
          <ul className="space-y-3">
            {commissions.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/commissions/${c.id}`}
                  className="block p-4 rounded-2xl border border-border bg-white hover:bg-surface space-y-1"
                >
                  <p className="font-medium text-text truncate">{c.description}</p>
                  <p className="text-xs text-muted">
                    {c.requestNumber} · {formatDate(c.createdAt)}
                  </p>
                  <CommissionBadge status={c.status} />
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="pt-3 text-lg font-display text-text">Orders and payments</h2>
        </section>
      )}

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
                <img src={sizedImage(order.items[0].imageSnapshot, 200)} alt="" className="w-14 h-16 rounded-lg object-cover" />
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
