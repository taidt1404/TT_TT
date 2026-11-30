import type { SupabaseClient } from "@supabase/supabase-js";
import type { MediaStorageAdapter } from "./types";

const BUCKET = "memories-media";

export class SupabaseStorageAdapter implements MediaStorageAdapter {
  constructor(private readonly supabase: SupabaseClient) {}

  async uploadImage(file: File, pathPrefix: string): Promise<{ storagePath: string }> {
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}.webp`;
    const storagePath = `${pathPrefix}/${uniqueName}`;

    const { error } = await this.supabase.storage
      .from(BUCKET)
      .upload(storagePath, file, {
        contentType: file.type || "image/webp",
        upsert: false,
      });

    if (error) {
      throw new Error(`Tải ảnh thất bại: ${error.message}`);
    }
    return { storagePath };
  }

  async getSignedUrls(
    paths: string[],
    expiresInSeconds = 3600
  ): Promise<Record<string, string>> {
    if (paths.length === 0) return {};
    const { data, error } = await this.supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths, expiresInSeconds);

    if (error || !data) return {};

    const result: Record<string, string> = {};
    for (const item of data) {
      if (item.path && item.signedUrl) {
        result[item.path] = item.signedUrl;
      }
    }
    return result;
  }

  async deleteMedia(paths: string[]): Promise<void> {
    if (paths.length === 0) return;
    await this.supabase.storage.from(BUCKET).remove(paths);
  }
}
