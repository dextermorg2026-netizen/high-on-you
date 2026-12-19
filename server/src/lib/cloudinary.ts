import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import { httpError } from "./httpError";

dotenv.config();

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

export const cloudinaryConfigured = Boolean(cloudName && apiKey && apiSecret);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
}

const ALLOWED_FOLDERS = ["products", "commissions"] as const;
export type UploadFolder = (typeof ALLOWED_FOLDERS)[number];

const ROOT_FOLDER = "art-store";
// Signed, so the browser cannot widen it.
const ALLOWED_FORMATS = "jpg,png,webp,heic";

export interface SignedUploadParams {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
  allowedFormats: string;
}

export function createSignedUploadParams(folder: UploadFolder): SignedUploadParams {
  if (!cloudinaryConfigured || !apiSecret) {
    throw Object.assign(new Error("Cloudinary is not configured on the server."), {
      statusCode: 503,
      code: "UPLOADS_NOT_CONFIGURED",
    });
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = `${ROOT_FOLDER}/${folder}`;
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder: fullFolder, allowed_formats: ALLOWED_FORMATS },
    apiSecret
  );
  return {
    timestamp,
    signature,
    apiKey: apiKey as string,
    cloudName: cloudName as string,
    folder: fullFolder,
    allowedFormats: ALLOWED_FORMATS,
  };
}

/** Rejects images that were not uploaded to our own Cloudinary folder. */
export function assertOwnUploads(images: Array<{ url: string; publicId: string }>, folder: UploadFolder): void {
  for (const { url, publicId } of images) {
    const path = `${ROOT_FOLDER}/${folder}/`;
    const valid =
      cloudName &&
      url.startsWith(`https://res.cloudinary.com/${cloudName}/image/upload/`) &&
      url.includes(`/${path}`) &&
      publicId.startsWith(path);
    if (!valid) throw httpError(400, "INVALID_IMAGE", "Please upload images using the upload button.");
  }
}
