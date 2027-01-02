import { getSupabaseClient } from "../lib/supabase.js";
export class StorageService {
  static readonly BUCKET_NAME = "class-photos";
  static async createSignedUploadUrl(
    filePath: string,
  ): Promise<{ signedUrl: string; token: string; path: string }> {
    const client = getSupabaseClient();
    const { data, error } = await client.storage
      .from(this.BUCKET_NAME)
      .createSignedUploadUrl(filePath);
    if (error) throw error;
    return {
      signedUrl: data.signedUrl,
      token: data.token,
      path: data.path,
    };
  }
  static async uploadPhoto(
    filePath: string,
    buffer: Buffer | Uint8Array,
    contentType: string = "image/jpeg",
  ): Promise<string> {
    const client = getSupabaseClient();
    const { data, error } = await client.storage
      .from(this.BUCKET_NAME)
      .upload(filePath, buffer, {
        contentType,
        upsert: true,
      });
    if (error) throw error;
    return data.path;
  }
  static async createSignedDownloadUrl(
    filePath: string,
    expiresInSeconds: number = 3600,
  ): Promise<string> {
    const client = getSupabaseClient();
    const { data, error } = await client.storage
      .from(this.BUCKET_NAME)
      .createSignedUrl(filePath, expiresInSeconds);
    if (error) throw error;
    return data.signedUrl;
  }

  /** Signs many photos in one request. Photos that cannot be signed are left out. */
  static async createSignedDownloadUrls(
    filePaths: string[],
    expiresInSeconds: number,
  ): Promise<Map<string, string>> {
    const urls = new Map<string, string>();
    if (filePaths.length === 0) return urls;
    const { data, error } = await getSupabaseClient()
      .storage.from(this.BUCKET_NAME)
      .createSignedUrls(filePaths, expiresInSeconds);
    if (error) {
      console.error("[Storage] Could not sign photos:", error.message);
      return urls;
    }
    for (const item of data) {
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
    }
    return urls;
  }
}
