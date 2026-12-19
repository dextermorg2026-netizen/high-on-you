import type { CommissionQuote, CommissionStatus } from "./types";

/**
 * The statuses the artist may move a commission to. Quotes, the customer's answer and
 * payments have their own actions: they set quoted, accepted, rejected, advance_paid and paid_full.
 */
export function nextCommissionStatuses(status: CommissionStatus): CommissionStatus[] {
  switch (status) {
    case "submitted":
    case "quoted":
    case "accepted":
      return ["cancelled"];
    case "advance_paid":
      return ["in_progress", "cancelled"];
    case "in_progress":
      return ["ready", "cancelled"];
    case "ready":
      return ["cancelled"];
    case "paid_full":
      return ["shipped", "cancelled"];
    case "shipped":
      return ["delivered"];
    default:
      return [];
  }
}

/** Splits a quote into whole-rupee payments, in paise. The two always add up to the price. */
export function commissionBalance(quote: Pick<CommissionQuote, "price" | "advancePercent">): {
  advance: number;
  balance: number;
} {
  const advance = Math.min(quote.price, Math.ceil((quote.price * quote.advancePercent) / 10000) * 100);
  return { advance, balance: quote.price - advance };
}
