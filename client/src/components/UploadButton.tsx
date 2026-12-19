import React, { useState } from "react";
import { ImagePlus } from "lucide-react";
import { MAX_UPLOAD_MB, UploadedImage, uploadImage, uploadsConfigured } from "../lib/images";

interface UploadButtonProps {
  folder: "products" | "commissions";
  /** How many more photos may be added. */
  remaining: number;
  onUploaded: (image: UploadedImage) => void;
  label?: string;
}

export const UploadButton: React.FC<UploadButtonProps> = ({ folder, remaining, onUploaded, label = "Add photos" }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!uploadsConfigured) {
    return <p className="text-sm text-muted">Photo upload is not available yet.</p>;
  }

  const upload = async (files: File[]) => {
    setBusy(true);
    setError(files.length > remaining ? `Only ${remaining} more can be added, so the rest were skipped.` : null);
    for (const file of files.slice(0, remaining)) {
      try {
        onUploaded(await uploadImage(file, folder));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
      }
    }
    setBusy(false);
  };

  return (
    <div className="space-y-1">
      <label
        className={`touch-target flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-dashed border-border bg-surface text-sm font-medium text-text focus-within:ring-2 focus-within:ring-pink-deep ${
          busy || remaining <= 0 ? "opacity-50" : "cursor-pointer"
        }`}
      >
        <ImagePlus className="w-5 h-5 text-pink-deep" />
        {busy ? "Uploading..." : label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,.heic"
          multiple={remaining > 1}
          disabled={busy || remaining <= 0}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = ""; // lets the same photo be chosen again after an error
            if (files.length > 0) upload(files);
          }}
          className="sr-only"
        />
      </label>
      <p className="text-xs text-muted">JPG, PNG, WebP or HEIC, up to {MAX_UPLOAD_MB} MB each.</p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
};
