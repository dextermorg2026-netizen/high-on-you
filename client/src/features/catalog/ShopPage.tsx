import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { useCategories, useProductPages, ProductsQueryParams } from "./api";
import { PageBand } from "../../components/PageBand";
import { ProductCard } from "../../components/ProductCard";

export const ShopPage: React.FC = () => {
  const [sort, setSort] = useState<ProductsQueryParams["sort"]>("newest");

  const [availability, setAvailability] = useState<"available" | "sold">("available");

  // Kept in the address, so searches and categories can be shared and survive the back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? undefined;
  const setParam = (name: "q" | "category", value: string) =>
    setSearchParams((params) => {
      if (value) params.set(name, value);
      else params.delete(name);
      return params;
    });
  const [searchText, setSearchText] = useState(query);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => setSearchText(query), [query]);
  const focusSearch = searchParams.has("search");
  useEffect(() => {
    if (!focusSearch) return;
    searchRef.current?.focus();
    setSearchParams(
      (params) => {
        params.delete("search");
        return params;
      },
      { replace: true }
    );
  }, [focusSearch, setSearchParams]);

  const { data: categories } = useCategories();
  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useProductPages({
    category,
    availability,
    sort,
    q: query || undefined,
  });
  const products = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <>
      <PageBand title="Shop Artworks" text="Original paintings and sketches, ready to send to you." tone="blue">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = searchText.trim();
            setParam("q", q);
          }}
          className="flex gap-2 max-w-lg"
        >
          <input
            ref={searchRef}
            type="search"
            aria-label="Search artworks"
            placeholder="Search by name or medium"
            value={searchText}
            maxLength={80}
            onChange={(e) => {
              setSearchText(e.target.value);
              if (e.target.value === "" && query) setParam("q", ""); // the clear button shows everything again
            }}
            className="touch-target flex-1 min-w-0 px-4 rounded-full bg-white text-text text-base"
          />
          <button
            type="submit"
            aria-label="Search"
            className="touch-target inline-flex items-center justify-center rounded-full bg-sun text-text"
          >
            <Search className="w-5 h-5" />
          </button>
        </form>
      </PageBand>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 max-w-[100vw] flex sm:flex-wrap gap-2 overflow-x-auto [scrollbar-width:none]">
          <button
            onClick={() => setParam("category", "")}
            className={`touch-target flex-shrink-0 px-5 rounded-full text-sm font-bold border-2 transition-colors ${
              !category ? "bg-text text-white border-text" : "bg-white text-text border-border hover:bg-surface"
            }`}
          >
            All
          </button>
          {categories?.map((c) => (
            <button
              key={c.id}
              onClick={() => setParam("category", c.slug)}
              className={`touch-target flex-shrink-0 px-5 rounded-full text-sm font-bold border-2 transition-colors ${
                category === c.slug
                  ? "bg-text text-white border-text"
                  : "bg-white text-text border-border hover:bg-surface"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <select
            aria-label="Availability"
            value={availability}
            onChange={(e) => setAvailability(e.target.value as "available" | "sold")}
            className="touch-target text-sm font-semibold border-2 border-border rounded-full px-3 bg-white text-text"
          >
            <option value="available">Available</option>
            <option value="sold">Sold</option>
          </select>
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => setSort(e.target.value as ProductsQueryParams["sort"])}
            className="touch-target text-sm font-semibold border-2 border-border rounded-full px-3 bg-white text-text"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] rounded-2xl bg-surface animate-pulse" />
          ))}
        </div>
      )}

      {isError && products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-muted text-sm">
          Could not load artworks right now. Please try again shortly.
        </div>
      )}

      {!isLoading && !isError && products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-muted text-sm">
          {query
            ? `Nothing matches "${query}".`
            : availability === "sold"
            ? "No sold artworks to show here yet."
            : category
              ? "Nothing available in this category right now."
              : "No artworks available right now. Check back soon!"}
        </div>
      )}

      {products.length > 0 && (
        <div className="art-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {hasNextPage && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="touch-target px-6 py-2.5 rounded-full border border-border bg-white text-sm font-medium text-text hover:bg-surface disabled:opacity-50"
          >
            {isFetchingNextPage ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
      </div>
    </>
  );
};
