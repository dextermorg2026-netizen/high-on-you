import { api } from "./apiClient";

export const uploadsConfigured = Boolean(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME);

/** Cloudinary's free plan also stops at 10 MB. */
export const MAX_UPLOAD_MB = 10;

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
}

interface SignedUpload {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
  allowedFormats: string;
}

/**
 * Asks Cloudinary for a resized copy in the best format for the browser, which also
 * makes iPhone HEIC photos viewable. Other addresses are returned unchanged.
 */
export function sizedImage(url: string, width: number): string {
  if (!url.startsWith("https://res.cloudinary.com/")) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

/** Sends a photo straight to Cloudinary, using a permit signed by our server. */
export async function uploadImage(file: File, folder: "products" | "commissions"): Promise<UploadedImage> {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`${file.name} is larger than ${MAX_UPLOAD_MB} MB.`);
  }
  const permit = await api.post<SignedUpload>("/uploads/sign", { folder });
  const body = new FormData();
  body.append("file", file);
  body.append("api_key", permit.apiKey);
  body.append("timestamp", String(permit.timestamp));
  body.append("signature", permit.signature);
  body.append("folder", permit.folder);
  body.append("allowed_formats", permit.allowedFormats);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${permit.cloudName}/image/upload`, {
    method: "POST",
    body,
  });
  // Cloudinary answers 400 for a bad file. Anything else is our setup or their service.
  if (res.status === 400) throw new Error(`${file.name} could not be read. Use a JPG, PNG, WebP or HEIC photo.`);
  if (!res.ok) throw new Error("Photo upload is not working right now. Please try again later.");
  const image = (await res.json()) as { secure_url: string; public_id: string; width: number; height: number };
  return { url: image.secure_url, publicId: image.public_id, width: image.width, height: image.height };
}
