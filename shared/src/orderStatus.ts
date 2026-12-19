import type { Order, OrderStatus } from "./types";

/** The statuses an admin may move an order to. Payment confirmation and expiry are automatic. */
export function nextOrderStatuses(order: Pick<Order, "status" | "payment">): OrderStatus[] {
  switch (order.status) {
    case "confirmed":
      return ["packed", "shipped", "cancelled"];
    case "packed":
      return ["shipped", "cancelled"];
    case "shipped":
      return ["delivered"];
    case "cancelled":
      return order.payment.status === "paid" ? ["refunded"] : [];
    default:
      return [];
  }
}
