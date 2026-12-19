import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/apiClient";
import { Order, OrderStatus, Product, Category, PaginatedResult } from "@art-store/shared";

export function useAdminProducts() {
  return useQuery({
    queryKey: ["admin", "products"],
    queryFn: () => api.get<PaginatedResult<Product>>("/admin/products", { limit: 60 }),
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => api.get<Category[]>("/admin/categories"),
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) => api.post<Product>("/admin/products", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Record<string, unknown> }) =>
      api.patch<Product>(`/admin/products/${id}`, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product"] }); // open product pages
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/products/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) => api.post<Category>("/admin/categories", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "categories"] });
      qc.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/categories/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "categories"] });
      qc.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

/** "refund" lists cancelled orders whose payment has not been returned. */
export type OrderFilter = OrderStatus | "all" | "refund";

export function useAdminOrders(filter: OrderFilter) {
  return useInfiniteQuery({
    queryKey: ["admin", "orders", filter],
    queryFn: ({ pageParam }) =>
      api.get<PaginatedResult<Order>>("/admin/orders", {
        status: filter === "all" || filter === "refund" ? undefined : filter,
        needsRefund: filter === "refund" ? "true" : undefined,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 0, // new orders should show whenever the page is opened
  });
}

function useOrderChange<T>(mutationFn: (input: T) => Promise<Order>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      // Cancelling puts artworks back on sale.
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product"] });
    },
  });
}

export function useChangeOrderStatus() {
  return useOrderChange(({ id, ...body }: { id: string; status: OrderStatus; note?: string }) =>
    api.patch<Order>(`/admin/orders/${id}/status`, body)
  );
}

export function useShipOrder() {
  return useOrderChange(({ id, ...body }: { id: string; courier: string; trackingId: string; url?: string }) =>
    api.post<Order>(`/admin/orders/${id}/ship`, body)
  );
}
