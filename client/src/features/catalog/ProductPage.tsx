import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ShieldCheck, Truck, ArrowLeft, ZoomIn } from "lucide-react";
import { useProduct } from "./api";
import { sizedImage } from "../../lib/images";
import { formatPaise } from "../../lib/format";
import { ImageZoom } from "../../components/ImageZoom";
import { useCartStore } from "../cart/cartStore";

export const ProductPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: product, isLoading, isError } = useProduct(slug);
  const addItem = useCartStore((s) => s.addItem);
  const [activeImage, setActiveImage] = useState(0);
  const [added, setAdded] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (product) document.title = `${product.title} | vybs.studio`;
  }, [product]);

  if (isLoading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-center text-muted text-sm">Loading artwork...</div>;
  }

  if (isError || !product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-display text-text">Artwork not found</h1>
        <p className="text-sm text-muted">It may have sold or been removed.</p>
        <Link to="/shop" className="inline-flex items-center gap-2 text-pink-deep font-medium text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to Shop
        </Link>
      </div>
    );
  }

  const isSold = product.status === "sold" || product.stock <= 0;
  const image = product.images[activeImage] || product.images[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 pb-32 md:pb-12">
      <div className="grid md:grid-cols-2 gap-8 lg:gap-14">
        <div className="space-y-3">
          <div className="art-mat rounded-2xl p-3 sm:p-6">
            <div className="aspect-[4/5] rounded-lg overflow-hidden bg-white">
            {image && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="View larger image"
                className="relative block w-full h-full cursor-zoom-in"
              >
                <img src={sizedImage(image.url, 1200)} alt={image.alt} className="w-full h-full object-cover" />
                <span className="absolute bottom-3 right-3 w-10 h-10 inline-flex items-center justify-center rounded-full bg-white/90 border border-border text-text">
                  <ZoomIn className="w-5 h-5" />
                </span>
              </button>
            )}
            </div>
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={img.publicId}
                  onClick={() => setActiveImage(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 flex-shrink-0 ${
                    i === activeImage ? "border-pink-deep" : "border-transparent"
                  }`}
                >
                  <img src={sizedImage(img.url, 200)} alt={img.alt} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-5xl font-display text-text">{product.title}</h1>
            <p className="text-3xl font-bold text-pink-deep">{formatPaise(product.price)}</p>
            {isSold && (
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-danger/10 text-danger text-xs font-semibold">
                Sold Out
              </span>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm border-y border-border py-4">
            <div>
              <dt className="text-xs text-muted">Medium</dt>
              <dd className="text-text font-medium">{product.medium}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Dimensions</dt>
              <dd className="text-text font-medium">
                {product.dimensions.width} × {product.dimensions.height} {product.dimensions.unit}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Framed</dt>
              <dd className="text-text font-medium">{product.framed ? "Yes" : "No"}</dd>
            </div>
          </dl>

          <p className="text-base text-text leading-relaxed whitespace-pre-line">{product.description}</p>

          <div className="grid grid-cols-2 gap-3 text-sm text-muted">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-deep" /> Hyderabad delivery, 3 to 4 days
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-pink-deep" /> Secure UPI &amp; card payments
            </div>
          </div>

          <button
            type="button"
            disabled={isSold}
            onClick={() => {
              addItem(product, 1);
              setAdded(true);
              setTimeout(() => setAdded(false), 1500);
            }}
            className="hidden md:inline-flex w-full items-center justify-center py-3.5 rounded-full bg-pink-deep text-white font-medium hover:bg-pink-deep/90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSold ? "Sold Out" : added ? "Added to Cart ✓" : "Add to Cart"}
          </button>
        </div>
      </div>

      {zoomOpen && image && (
        <ImageZoom
          images={product.images}
          index={activeImage}
          onIndexChange={setActiveImage}
          onClose={() => setZoomOpen(false)}
        />
      )}

      {/* Sticky mobile add-to-cart bar */}
      <div className="md:hidden fixed bottom-16 left-0 right-0 p-3 bg-white border-t border-border z-30">
        <button
          type="button"
          disabled={isSold}
          onClick={() => {
            addItem(product, 1);
            setAdded(true);
            setTimeout(() => setAdded(false), 1500);
          }}
          className="touch-target w-full inline-flex items-center justify-center py-3 rounded-full bg-pink-deep text-white font-medium disabled:opacity-50"
        >
          {isSold ? "Sold Out" : added ? "Added to Cart ✓" : `Add to Cart • ${formatPaise(product.price)}`}
        </button>
      </div>
    </div>
  );
};
