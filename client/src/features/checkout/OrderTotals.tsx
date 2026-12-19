import React from "react";
import type { CheckoutQuote } from "@art-store/shared";
import { sizedImage } from "../../lib/images";
import { formatPaise } from "../../lib/format";

type Totals = Omit<CheckoutQuote, "codFee"> & { codFee?: number };

/** Item lines and totals, exactly as calculated by the server. */
export const OrderTotals: React.FC<Totals> = ({ items, subtotal, shippingFee, codFee, total }) => (
  <div className="space-y-4 text-sm">
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.productId} className="flex items-center gap-3">
          {i.imageSnapshot && (
            <img src={sizedImage(i.imageSnapshot, 200)} alt="" className="w-12 h-14 rounded-lg object-cover bg-surface" />
          )}
          <span className="flex-1 min-w-0 text-text">
            {i.titleSnapshot}
            {i.qty > 1 && <span className="text-muted"> × {i.qty}</span>}
          </span>
          <span className="text-text">{formatPaise(i.priceSnapshot * i.qty)}</span>
        </li>
      ))}
    </ul>
    <dl className="border-t border-border pt-3 space-y-1.5">
      <Row label="Subtotal" value={formatPaise(subtotal)} />
      <Row label="Shipping" value={shippingFee === 0 ? "Free" : formatPaise(shippingFee)} />
      {Boolean(codFee) && <Row label="Cash on delivery fee" value={formatPaise(codFee ?? 0)} />}
      <div className="flex justify-between pt-2 text-base font-semibold text-text">
        <dt>Total</dt>
        <dd>{formatPaise(total)}</dd>
      </div>
    </dl>
  </div>
);

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex justify-between text-muted">
    <dt>{label}</dt>
    <dd>{value}</dd>
  </div>
);
