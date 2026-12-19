import React from "react";

export const OrdersPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-4">
      <h1 className="text-3xl font-serif text-text">My Orders</h1>
      <p className="text-sm text-muted">Track delivery status, view invoices, and manage past purchases.</p>
      <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-muted text-sm">
        Orders list will connect to the authenticated `/api/v1/orders` endpoint in Phase 3.
      </div>
    </div>
  );
};
