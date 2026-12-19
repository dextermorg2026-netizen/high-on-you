import React from "react";
import { Link } from "react-router-dom";
import { Product } from "@art-store/shared";
import { sizedImage } from "../lib/images";
import { formatPaise } from "../lib/format";

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const cover = product.images[0];
  const isSold = product.status === "sold" || product.stock <= 0;

  return (
    <Link
      to={`/shop/${product.slug}`}
      className="group block rounded-2xl border border-border bg-white overflow-hidden hover:shadow-card transition-shadow"
    >
      <div className="relative aspect-[4/5] bg-surface overflow-hidden">
        {cover ? (
          <img
            src={sizedImage(cover.url, 600)}
            alt={cover.alt}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted text-xs">No image</div>
        )}
        {isSold && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-text/80 text-white text-[10px] font-semibold uppercase tracking-wide">
            Sold
          </span>
        )}
      </div>
      <div className="p-3 space-y-0.5">
        <h3 className="font-serif text-sm font-medium text-text truncate">{product.title}</h3>
        <p className="text-xs text-muted truncate">{product.medium}</p>
        <p className="text-sm font-semibold text-text pt-0.5">{formatPaise(product.price)}</p>
      </div>
    </Link>
  );
};
