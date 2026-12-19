import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api } from "../../lib/apiClient";
import { Product, Category, PaginatedResult } from "@art-store/shared";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/categories"),
  });
}

export interface ProductsQueryParams {
  q?: string;
  category?: string;
  availability?: "available" | "sold";
  sort?: "newest" | "price_asc" | "price_desc";
}

export function useProducts(params: ProductsQueryParams = {}) {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () =>
      api.get<PaginatedResult<Product>>("/products", {
        category: params.category,
        availability: params.availability,
        sort: params.sort,
      }),
  });
}

export function useProductPages(params: ProductsQueryParams) {
  return useInfiniteQuery({
    queryKey: ["products", "pages", params],
    queryFn: ({ pageParam }) =>
      api.get<PaginatedResult<Product>>("/products", {
        category: params.category,
        availability: params.availability,
        sort: params.sort,
        q: params.q,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: () => api.get<Product>(`/products/${slug}`),
    enabled: Boolean(slug),
  });
}
