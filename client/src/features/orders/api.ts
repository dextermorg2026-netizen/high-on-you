import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CheckoutQuote, Order, PaymentMethod, SiteSettings, UserProfile } from "@art-store/shared";
import { api } from "../../lib/apiClient";
import { useAuthStore } from "../../lib/auth";
import { openRazorpay } from "../../lib/razorpay";

// Personal data is cached per user, so it never shows up after switching accounts.
function useUid(): string | undefined {
  return useAuthStore((s) => s.user?.uid);
}

export function useSettings() {
  return useQuery({ queryKey: ["settings"], queryFn: () => api.get<SiteSettings>("/settings/public") });
}

export function useProfile() {
  const uid = useUid();
  return useQuery({
    queryKey: ["me", uid],
    queryFn: () => api.get<UserProfile>("/me"),
    enabled: Boolean(uid),
  });
}

export type AddressFields = Omit<UserProfile["addresses"][number], "id">;

export function useAddAddress() {
  const qc = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn: (address: AddressFields) => api.post<UserProfile>("/me/addresses", address),
    onSuccess: (profile) => qc.setQueryData(["me", uid], profile),
  });
}

export function useRemoveAddress() {
  const qc = useQueryClient();
  const uid = useUid();
  return useMutation({
    mutationFn: (id: string) => api.delete<UserProfile>(`/me/addresses/${id}`),
    onSuccess: (profile) => qc.setQueryData(["me", uid], profile),
  });
}

export interface CartLine {
  productId: string;
  qty: number;
}

export function useQuote(items: CartLine[], paymentMethod: PaymentMethod) {
  const uid = useUid();
  return useQuery({
    queryKey: ["quote", uid, items, paymentMethod],
    queryFn: () => api.post<CheckoutQuote>("/checkout/quote", { items, paymentMethod }),
    enabled: Boolean(uid) && items.length > 0,
    staleTime: 0, // prices and stock can change at any time
    retry: false,
  });
}

export function useOrders() {
  const uid = useUid();
  return useQuery({
    queryKey: ["orders", uid],
    queryFn: () => api.get<Order[]>("/orders"),
    enabled: Boolean(uid),
    staleTime: 0,
  });
}

export function useOrder(id: string | undefined, poll: boolean) {
  const uid = useUid();
  return useQuery({
    queryKey: ["order", uid, id],
    queryFn: () => api.get<Order>(`/orders/${id}`),
    enabled: Boolean(uid && id),
    staleTime: 0,
    refetchInterval: (query) => (poll && query.state.data?.status === "pending_payment" ? 4000 : false),
  });
}

function useStoreOrder() {
  const qc = useQueryClient();
  const uid = useUid();
  return (order: Order) => {
    qc.setQueryData(["order", uid, order.id], order);
    qc.invalidateQueries({ queryKey: ["orders", uid] });
    // Placing or cancelling an order changes stock.
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
    qc.invalidateQueries({ queryKey: ["commission"] });
    qc.invalidateQueries({ queryKey: ["commissions"] });
  };
}

export function useCreateOrder() {
  const storeOrder = useStoreOrder();
  return useMutation({
    mutationFn: (input: { items: CartLine[]; addressId: string; paymentMethod: PaymentMethod }) =>
      api.post<Order>("/orders", input),
    onSuccess: storeOrder,
  });
}

export function useCancelOrder() {
  const storeOrder = useStoreOrder();
  return useMutation({
    mutationFn: (id: string) => api.post<Order>(`/orders/${id}/cancel`),
    onSuccess: storeOrder,
  });
}

/** Opens the payment window, then has the server verify the result. Null means it was closed unpaid. */
export function usePayOrder() {
  const storeOrder = useStoreOrder();
  const email = useAuthStore((s) => s.user?.email);
  return useMutation({
    mutationFn: async (order: Order): Promise<Order | null> => {
      const paid = await openRazorpay(order, email);
      if (!paid) return null;
      try {
        return await api.post<Order>("/payments/verify", {
          orderId: order.id,
          razorpayOrderId: paid.razorpay_order_id,
          razorpayPaymentId: paid.razorpay_payment_id,
          razorpaySignature: paid.razorpay_signature,
        });
      } catch {
        // They may well have paid, so never offer to pay again: the order page keeps checking.
        return order;
      }
    },
    onSuccess: (order) => {
      if (order) storeOrder(order);
    },
  });
}
