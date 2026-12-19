import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { useCategories, useProductPages, ProductsQueryParams } from "./api";
import { ProductCard } from "../../components/ProductCard";

export const ShopPage: React.FC = () => {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<ProductsQueryParams["sort"]>("newest");

  const [availability, setAvailability] = useState<"available" | "sold">("available");

  // Kept in the address, so searches can be shared and survive the back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-serif text-text">Shop Artworks</h1>
        <p className="text-muted text-sm">Browse ready-to-ship original canvas paintings and sketches.</p>
      </div>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const q = searchText.trim();
          setSearchParams(q ? { q } : {});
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
            if (e.target.value === "" && query) setSearchParams({}); // the clear button shows everything again
          }}
          className="touch-target flex-1 min-w-0 px-4 rounded-full border border-border bg-white text-base"
        />
        <button
          type="submit"
          aria-label="Search"
          className="touch-target inline-flex items-center justify-center rounded-full border border-border bg-white text-text hover:bg-surface"
        >
          <Search className="w-5 h-5" />
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory(undefined)}
            className={`touch-target px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              !category ? "bg-pink-deep text-white border-pink-deep" : "bg-white text-text border-border hover:bg-surface"
            }`}
          >
            All
          </button>
          {categories?.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.slug)}
              className={`touch-target px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                category === c.slug
                  ? "bg-pink-deep text-white border-pink-deep"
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
            className="touch-target text-xs font-medium border border-border rounded-full px-3 py-1.5 bg-white text-text"
          >
            <option value="available">Available</option>
            <option value="sold">Sold</option>
          </select>
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(e) => setSort(e.target.value as ProductsQueryParams["sort"])}
            className="touch-target text-xs font-medium border border-border rounded-full px-3 py-1.5 bg-white text-text"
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
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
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
  );
};
