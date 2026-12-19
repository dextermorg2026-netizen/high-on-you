import React from "react";
import { Link } from "react-router-dom";
import { Product } from "@art-store/shared";
import { sizedImage } from "../lib/images";
import { formatPaise } from "../lib/format";

/** Inside an `art-grid`, each card gets the next mat colour from the paintbox. */
export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const cover = product.images[0];
  const isSold = product.status === "sold" || product.stock <= 0;

  return (
    <Link to={`/shop/${product.slug}`} className="group block">
      <div className="art-mat relative rounded-2xl p-2.5 sm:p-4">
        <div className="aspect-[4/5] rounded-lg overflow-hidden bg-white">
          {cover ? (
            <img
              src={sizedImage(cover.url, 600)}
              alt={cover.alt}
              loading="lazy"
              className="w-full h-full object-cover motion-safe:transition-transform duration-300 motion-safe:group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted text-sm">No photo</div>
          )}
        </div>
        {isSold && (
          <span className="absolute top-4 left-4 sm:top-6 sm:left-6 px-3 py-1 rounded-full bg-text text-white text-xs font-bold">
            Sold
          </span>
        )}
      </div>
      <div className="pt-3 px-1">
        <h3 className="text-base sm:text-lg leading-snug line-clamp-2 group-hover:text-pink-deep transition-colors">
          {product.title}
        </h3>
        <p className="text-sm text-muted truncate">{product.medium}</p>
        <p className="text-base sm:text-lg font-bold text-pink-deep">{formatPaise(product.price)}</p>
      </div>
    </Link>
  );
};
