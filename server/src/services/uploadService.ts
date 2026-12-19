import { createSignedUploadParams, SignedUploadParams, UploadFolder } from "../lib/cloudinary";

export function signUpload(folder: UploadFolder): SignedUploadParams {
  return createSignedUploadParams(folder);
}
