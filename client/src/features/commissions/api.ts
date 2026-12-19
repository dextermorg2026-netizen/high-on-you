import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CommissionStatus, CustomRequest, Order, PaginatedResult } from "@art-store/shared";
import { api } from "../../lib/apiClient";
import { useAuthStore } from "../../lib/auth";

export function useCommissions() {
  const uid = useAuthStore((s) => s.user?.uid);
  return useQuery({
    queryKey: ["commissions", uid],
    queryFn: () => api.get<CustomRequest[]>("/commissions"),
    enabled: Boolean(uid),
    staleTime: 0,
  });
}

/** Checks for new messages and updates while the page is open. */
export function useCommission(id: string | undefined) {
  const uid = useAuthStore((s) => s.user?.uid);
  return useQuery({
    queryKey: ["commission", uid, id],
    queryFn: () => api.get<CustomRequest>(`/commissions/${id}`),
    enabled: Boolean(uid && id),
    staleTime: 0,
    refetchInterval: 30_000,
  });
}

export interface NewCommission {
  description: string;
  referenceImages: Array<{ url: string; publicId: string }>;
  size: string;
  medium: string;
  framed: boolean;
  deadline?: string;
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["commissions"] });
    qc.invalidateQueries({ queryKey: ["commission"] });
    qc.invalidateQueries({ queryKey: ["admin", "commissions"] });
  };
}

export function useCreateCommission() {
  return useMutation({
    mutationFn: (input: NewCommission) => api.post<CustomRequest>("/commissions", input),
    onSuccess: useRefresh(),
  });
}

/** Starts (or resumes) the payment that is due and returns its order. */
export function useCommissionPayment(id: string) {
  return useMutation({
    mutationFn: (addressId?: string) =>
      addressId
        ? api.post<Order>(`/commissions/${id}/accept`, { addressId })
        : api.post<Order>(`/commissions/${id}/pay-balance`),
    onSuccess: useRefresh(),
  });
}

export function useRejectQuote(id: string) {
  return useMutation({
    mutationFn: () => api.post<CustomRequest>(`/commissions/${id}/reject`),
    onSuccess: useRefresh(),
  });
}

export function useSendMessage(id: string, from: "customer" | "admin") {
  const base = from === "admin" ? "/admin/commissions" : "/commissions";
  return useMutation({
    mutationFn: (text: string) => api.post<CustomRequest>(`${base}/${id}/messages`, { text }),
    onSuccess: useRefresh(),
  });
}

// ---- Artist ----

export function useAdminCommissions(status: CommissionStatus | "all") {
  return useInfiniteQuery({
    queryKey: ["admin", "commissions", status],
    queryFn: ({ pageParam }) =>
      api.get<PaginatedResult<CustomRequest>>("/admin/commissions", {
        status: status === "all" ? undefined : status,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 0,
  });
}

export type AdminAction =
  | { type: "quote"; price: number; advancePercent: number; estimatedDays: number; note?: string; validUntilDays: number }
  | { type: "status"; status: CommissionStatus }
  | { type: "ship"; courier: string; trackingId: string; url?: string }
  | { type: "photo"; url: string; publicId: string; caption?: string };

export function useAdminAction(id: string) {
  const refresh = useRefresh();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (action: AdminAction) => {
      const base = `/admin/commissions/${id}`;
      const { type, ...body } = action;
      switch (type) {
        case "quote":
          return api.post<CustomRequest>(`${base}/quote`, body);
        case "status":
          return api.patch<CustomRequest>(`${base}/status`, body);
        case "ship":
          return api.post<CustomRequest>(`${base}/ship`, body);
        case "photo":
          return api.post<CustomRequest>(`${base}/progress-images`, body);
      }
    },
    onSuccess: () => {
      refresh();
      qc.invalidateQueries({ queryKey: ["admin", "orders"] }); // cancelling can create a refund
    },
  });
}
