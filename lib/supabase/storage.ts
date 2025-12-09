import { supabase } from "./client";

const EVIDENCE_BUCKET = "evidence";

export interface UploadResult {
  url: string;
  path: string;
}

/**
 * Upload an image file to Supabase Storage
 * @param userId - The user's ID (used for folder organization)
 * @param file - The file to upload
 * @param type - Either 'image' or 'screenshot' (determines subfolder)
 * @returns The public URL and storage path of the uploaded file
 */
export async function uploadEvidenceImage(
  userId: string,
  file: File,
  type: "image" | "screenshot"
): Promise<UploadResult> {
  // Generate unique filename with timestamp
  const timestamp = Date.now();
  const extension = file.name.split(".").pop() ?? "png";
  const filename = `${timestamp}.${extension}`;
  const folder = type === "screenshot" ? "screenshots" : "images";
  const path = `${userId}/${folder}/${filename}`;

  const { error } = await supabase.storage
    .from(EVIDENCE_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(`Failed to upload file: ${error.message}`);
  }

  // Get signed URL (valid for 1 year) since bucket is private
  const { data: urlData, error: urlError } = await supabase.storage
    .from(EVIDENCE_BUCKET)
    .createSignedUrl(path, 60 * 60 * 24 * 365); // 1 year

  if (urlError || !urlData?.signedUrl) {
    throw new Error(`Failed to get signed URL: ${urlError?.message ?? "Unknown error"}`);
  }

  return {
    url: urlData.signedUrl,
    path,
  };
}

/**
 * Delete an evidence image from storage
 * @param path - The storage path of the file to delete
 */
export async function deleteEvidenceImage(path: string): Promise<void> {
  const { error } = await supabase.storage
    .from(EVIDENCE_BUCKET)
    .remove([path]);

  if (error) {
    throw new Error(`Failed to delete file: ${error.message}`);
  }
}

/**
 * Get a fresh signed URL for an existing file
 * @param path - The storage path of the file
 * @returns A new signed URL valid for 1 year
 */
export async function getSignedUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(EVIDENCE_BUCKET)
    .createSignedUrl(path, 60 * 60 * 24 * 365); // 1 year

  if (error || !data?.signedUrl) {
    throw new Error(`Failed to get signed URL: ${error?.message ?? "Unknown error"}`);
  }

  return data.signedUrl;
}
