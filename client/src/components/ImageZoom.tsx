import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { sizedImage } from "../lib/images";
import type { ProductImage } from "@art-store/shared";

const ZOOM = 2.5;

interface ImageZoomProps {
  images: ProductImage[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * Full-screen artwork viewer. Tapping the image zooms in on that point; the
 * enlarged image is then panned by scrolling. A native <dialog> provides the
 * focus trap, Escape to close, and returning focus to the opener.
 */
export const ImageZoom: React.FC<ImageZoomProps> = ({ images, index, onIndexChange, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Tapped point as a fraction of the view, or null when not zoomed.
  const [focus, setFocus] = useState<{ x: number; y: number } | null>(null);
  const image = images[index];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !focus) return;
    el.scrollLeft = focus.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = focus.y * el.scrollHeight - el.clientHeight / 2;
  }, [focus]);

  const show = (next: number) => {
    setFocus(null);
    onIndexChange((next + images.length) % images.length);
  };

  const toggleZoom = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (focus) {
      setFocus(null);
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    // Keyboard activation has no pointer position (detail is 0), so zoom on the centre.
    setFocus(
      e.detail === 0
        ? { x: 0.5, y: 0.5 }
        : { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height }
    );
  };

  const control =
    "absolute z-10 w-11 h-11 inline-flex items-center justify-center rounded-full bg-white border border-border text-text";
  const size = focus ? `${ZOOM * 100}%` : "100%";

  return (
    <dialog
      ref={dialogRef}
      aria-label="Artwork image viewer"
      onClose={onClose}
      onKeyDown={(e) => {
        if (images.length < 2 || focus) return; // arrow keys pan while zoomed
        if (e.key === "ArrowLeft") show(index - 1);
        if (e.key === "ArrowRight") show(index + 1);
      }}
      className="fixed inset-0 m-0 p-0 w-full h-full max-w-none max-h-none bg-white"
    >
      <div ref={scrollRef} className="w-full h-full overflow-auto">
        <button
          type="button"
          onClick={toggleZoom}
          aria-label={focus ? "Zoom out" : "Zoom in"}
          style={{ width: size, height: size }}
          className={`block ${focus ? "cursor-zoom-out" : "cursor-zoom-in"}`}
        >
          <img src={sizedImage(image.url, 2000)} alt={image.alt} className="w-full h-full object-contain" />
        </button>
      </div>

      <button
        type="button"
        // Closing the dialog itself returns focus to the page, then fires onClose.
        onClick={() => dialogRef.current?.close()}
        aria-label="Close"
        className={`${control} top-3 right-3`}
      >
        <X className="w-5 h-5" />
      </button>
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => show(index - 1)}
            aria-label="Previous image"
            className={`${control} bottom-4 left-4`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => show(index + 1)}
            aria-label="Next image"
            className={`${control} bottom-4 right-4`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}
    </dialog>
  );
};
