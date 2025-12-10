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

const AVATARS_BUCKET = "avatars";

/**
 * Upload an avatar image to Supabase Storage
 * @param userId - The user's ID (used for folder organization)
 * @param file - The image file to upload
 * @returns The public URL of the uploaded avatar
 */
export async function uploadAvatar(
  userId: string,
  file: File
): Promise<string> {
  // Generate unique filename with timestamp
  const timestamp = Date.now();
  const extension = file.name.split(".").pop() ?? "png";
  const filename = `${timestamp}.${extension}`;
  const path = `${userId}/${filename}`;

  const { error } = await supabase.storage
    .from(AVATARS_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: true, // Allow overwriting for avatar updates
    });

  if (error) {
    throw new Error(`Failed to upload avatar: ${error.message}`);
  }

  // Get public URL for avatars (bucket should be public)
  const { data: urlData } = supabase.storage
    .from(AVATARS_BUCKET)
    .getPublicUrl(path);

  return urlData.publicUrl;
}

/**
 * Delete an avatar from storage
 * @param userId - The user's ID
 * @param avatarUrl - The full URL of the avatar to identify the path
 */
export async function deleteAvatar(userId: string, avatarUrl: string): Promise<void> {
  // Extract the path from the URL
  const urlParts = avatarUrl.split(`${AVATARS_BUCKET}/`);
  if (urlParts.length < 2) return;

  const path = urlParts[1];

  const { error } = await supabase.storage
    .from(AVATARS_BUCKET)
    .remove([path]);

  if (error) {
    throw new Error(`Failed to delete avatar: ${error.message}`);
  }
}
