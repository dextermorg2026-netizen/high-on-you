import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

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

export interface SignedUploadParams {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
}

export function createSignedUploadParams(folder: UploadFolder): SignedUploadParams {
  if (!cloudinaryConfigured || !apiSecret) {
    throw Object.assign(new Error("Cloudinary is not configured on the server."), {
      statusCode: 503,
      code: "UPLOADS_NOT_CONFIGURED",
    });
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = `art-store/${folder}`;
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder: fullFolder },
    apiSecret
  );
  return {
    timestamp,
    signature,
    apiKey: apiKey as string,
    cloudName: cloudName as string,
    folder: fullFolder,
  };
}
