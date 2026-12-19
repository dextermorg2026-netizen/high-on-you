import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import type { ProductImage } from "@art-store/shared";
import { UploadButton } from "../../components/UploadButton";
import { sizedImage, uploadsConfigured } from "../../lib/images";

const MAX_IMAGES = 8;

interface ProductImagesFieldProps {
  images: ProductImage[];
  /** Takes an updater, because several uploads can finish between renders. */
  onChange: (update: (images: ProductImage[]) => ProductImage[]) => void;
}

/** Photos of an artwork, in display order. The first one is the cover. */
export const ProductImagesField: React.FC<ProductImagesFieldProps> = ({ images, onChange }) => {
  const [link, setLink] = useState("");

  const move = (from: number, to: number) =>
    onChange((all) => {
      const next = [...all];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });

  const buttonClass = "touch-target inline-flex items-center justify-center text-muted hover:text-text disabled:opacity-30";

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-text">Photos</legend>
      {images.map((image, i) => (
        <div key={image.publicId} className="flex items-center gap-2 p-2 rounded-xl border border-border">
          <img src={sizedImage(image.url, 200)} alt="" className="w-14 h-16 rounded-lg object-cover bg-surface" />
          <label className="flex-1 min-w-0 text-xs text-muted">
            {i === 0 ? "Cover photo description" : "Description"}
            <input
              value={image.alt}
              maxLength={150}
              placeholder="Uses the title if left blank"
              onChange={(e) => {
                const alt = e.target.value;
                onChange((all) => all.map((x) => (x.publicId === image.publicId ? { ...x, alt } : x)));
              }}
              className="mt-0.5 w-full touch-target px-2 py-1.5 rounded-lg border border-border text-base text-text"
            />
          </label>
          <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move photo ${i + 1} earlier`} className={buttonClass}>
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={i === images.length - 1}
            onClick={() => move(i, i + 1)}
            aria-label={`Move photo ${i + 1} later`}
            className={buttonClass}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onChange((all) => all.filter((x) => x.publicId !== image.publicId))}
            aria-label={`Remove photo ${i + 1}`}
            className={buttonClass}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}

      <UploadButton
        folder="products"
        remaining={MAX_IMAGES - images.length}
        onUploaded={(image) => onChange((all) => [...all, { ...image, alt: "" }])}
      />

      {/* Lets artworks be added before Cloudinary is connected. */}
      {!uploadsConfigured && (
        <div className="flex gap-2">
          <input
            type="url"
            aria-label="Photo link"
            placeholder="Paste a photo link"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            className="flex-1 min-w-0 touch-target px-3 py-2 rounded-lg border border-border text-base"
          />
          <button
            type="button"
            disabled={!link.startsWith("https://") || images.length >= MAX_IMAGES}
            onClick={() => {
              const url = link;
              onChange((all) => [...all, { url, publicId: `manual/${Date.now()}`, width: 800, height: 1000, alt: "" }]);
              setLink("");
            }}
            className="touch-target px-4 rounded-lg border border-border text-sm font-medium text-text disabled:opacity-50"
          >
            Add
          </button>
        </div>
      )}
    </fieldset>
  );
};
