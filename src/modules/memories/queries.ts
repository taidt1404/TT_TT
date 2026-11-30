import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SupabaseStorageAdapter } from "./storage/supabase-adapter";
import type { MemoryMedia, MemoryWithMedia } from "./types";

interface RawMediaRow {
  id: string;
  memory_id: string;
  media_type: "image" | "video_link";
  storage_path: string | null;
  external_url: string | null;
  caption: string | null;
  sort_order: number;
}

export async function listMemories(filters?: {
  chapterId?: string;
  mood?: string;
  query?: string;
  limit?: number;
}): Promise<MemoryWithMedia[]> {
  const supabase = await createServerSupabaseClient();
  let q = supabase
    .from("memories")
    .select("*, memory_media(*)")
    .order("happened_at", { ascending: false });

  if (filters?.chapterId) q = q.eq("chapter_id", filters.chapterId);
  if (filters?.mood) q = q.eq("mood", filters.mood);
  if (filters?.query?.trim()) {
    const term = `%${filters.query.trim()}%`;
    q = q.or(`title.ilike.${term},content.ilike.${term},location_name.ilike.${term}`);
  }
  if (filters?.limit) q = q.limit(filters.limit);

  const { data, error } = await q;
  if (error || !data) return [];

  const allPaths = data.flatMap((m) =>
    ((m.memory_media ?? []) as RawMediaRow[])
      .map((mm) => mm.storage_path)
      .filter((p): p is string => Boolean(p))
  );

  const storage = new SupabaseStorageAdapter(supabase);
  const signedMap = await storage.getSignedUrls(allPaths);

  return data.map((row) => ({
    id: row.id,
    chapterId: row.chapter_id,
    title: row.title,
    content: row.content,
    happenedAt: row.happened_at,
    locationName: row.location_name,
    latitude: row.latitude,
    longitude: row.longitude,
    mood: row.mood,
    tags: row.tags ?? [],
    visibility: row.visibility,
    createdBy: row.created_by,
    media: ((row.memory_media ?? []) as RawMediaRow[])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map<MemoryMedia>((mm) => ({
        id: mm.id,
        memoryId: mm.memory_id,
        mediaType: mm.media_type,
        storagePath: mm.storage_path,
        signedUrl: mm.storage_path ? (signedMap[mm.storage_path] ?? null) : null,
        externalUrl: mm.external_url,
        caption: mm.caption,
        sortOrder: mm.sort_order,
      })),
  }));
}

export async function getMemoryById(id: string): Promise<MemoryWithMedia | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("memories")
    .select("*, memory_media(*)")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;

  const rawMedia = (data.memory_media ?? []) as RawMediaRow[];
  const paths = rawMedia
    .map((m) => m.storage_path)
    .filter((p): p is string => Boolean(p));

  const storage = new SupabaseStorageAdapter(supabase);
  const signedMap = await storage.getSignedUrls(paths);

  return {
    id: data.id,
    chapterId: data.chapter_id,
    title: data.title,
    content: data.content,
    happenedAt: data.happened_at,
    locationName: data.location_name,
    latitude: data.latitude,
    longitude: data.longitude,
    mood: data.mood,
    tags: data.tags ?? [],
    visibility: data.visibility,
    createdBy: data.created_by,
    media: rawMedia
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((mm) => ({
        id: mm.id,
        memoryId: mm.memory_id,
        mediaType: mm.media_type,
        storagePath: mm.storage_path,
        signedUrl: mm.storage_path ? (signedMap[mm.storage_path] ?? null) : null,
        externalUrl: mm.external_url,
        caption: mm.caption,
        sortOrder: mm.sort_order,
      })),
  };
}
