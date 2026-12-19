import { Order, OrderStatus, OrderTracking, PaginatedResult, nextOrderStatuses } from "@art-store/shared";
import { getDb, WhereClause } from "../lib/db";
import { httpError } from "../lib/httpError";
import { loadOrderProducts, ORDERS, returnStock, withStatus } from "./orderService";

const PAGE_SIZE = 30;

export interface AdminOrderQuery {
  status?: OrderStatus;
  needsRefund?: boolean;
  cursor?: string;
}

export async function listAllOrders(query: AdminOrderQuery): Promise<PaginatedResult<Order>> {
  const where: WhereClause[] = [];
  if (query.needsRefund) {
    // Money was taken for an order that will not be sent.
    where.push({ field: "status", op: "==", value: "cancelled" });
    where.push({ field: "payment.status", op: "==", value: "paid" });
  } else if (query.status) {
    where.push({ field: "status", op: "==", value: query.status });
  }
  // Commission payments are handled on the commission itself; only their refunds are listed here.
  if (!query.needsRefund) where.push({ field: "source", op: "==", value: "cart" });
  const docs = await getDb().list<Order>(ORDERS, {
    where,
    orderByField: "createdAt",
    orderDirection: "desc",
    limit: PAGE_SIZE,
    cursor: query.cursor,
  });
  return {
    items: docs.map((d) => d.data),
    nextCursor: docs.length === PAGE_SIZE ? docs[docs.length - 1].id : null,
  };
}

/**
 * Moves an order one step along. Cancelling returns its stock. "refunded" only records
 * that the money was sent back; the refund itself is made in the Razorpay dashboard.
 */
export async function changeOrderStatus(
  id: string,
  status: OrderStatus,
  extra: { note?: string; tracking?: OrderTracking } = {}
): Promise<Order> {
  return getDb().runTransaction(async (tx) => {
    const doc = await tx.get<Order>(ORDERS, id);
    if (!doc) throw httpError(404, "ORDER_NOT_FOUND", "Order not found.");
    const order = doc.data;
    if (!nextOrderStatuses(order).includes(status)) {
      throw httpError(409, "INVALID_STATUS_CHANGE", `This order cannot go from ${order.status} to ${status}.`);
    }

    const at = new Date().toISOString();
    const next = withStatus(order, status, at, extra.note);
    if (extra.tracking) next.tracking = extra.tracking;
    if (status === "delivered" && order.payment.method === "cod") {
      next.payment = { ...order.payment, status: "paid" }; // cash is collected on delivery
    }
    if (status === "refunded") next.payment = { ...order.payment, status: "refunded" };

    if (status === "cancelled") {
      // Firestore needs every read in a transaction to come before the first write.
      const products = await loadOrderProducts(tx, order);
      returnStock(tx, order, products, at);
    }
    tx.set(ORDERS, id, next);
    return next;
  });
}
