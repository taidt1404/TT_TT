"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createMemorySchema } from "./schemas";
import { SupabaseStorageAdapter } from "./storage/supabase-adapter";

export async function createMemoryAction(
  payload: unknown
): Promise<{ error?: string; memoryId?: string }> {
  const parsed = createMemorySchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu kỷ niệm không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: memory, error: memError } = await supabase
    .from("memories")
    .insert({
      chapter_id: parsed.data.chapterId ?? null,
      title: parsed.data.title,
      content: parsed.data.content,
      happened_at: parsed.data.happenedAt,
      location_name: parsed.data.locationName ?? null,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      mood: parsed.data.mood ?? null,
      tags: parsed.data.tags,
      visibility: parsed.data.visibility,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (memError || !memory) {
    return { error: "Không thể lưu kỷ niệm." };
  }

  if (parsed.data.media.length > 0) {
    const mediaRows = parsed.data.media.map((m, idx) => ({
      memory_id: memory.id,
      media_type: m.mediaType,
      storage_path: m.mediaType === "image" ? m.storagePath ?? null : null,
      external_url: m.mediaType === "video_link" ? m.externalUrl ?? null : null,
      caption: m.caption ?? null,
      sort_order: idx,
    }));

    const { error: mediaError } = await supabase
      .from("memory_media")
      .insert(mediaRows);

    if (mediaError) {
      await supabase.from("memories").delete().eq("id", memory.id);
      return { error: "Không thể lưu ảnh đính kèm của kỷ niệm." };
    }
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/bucket-map");
  revalidatePath("/archive");
  return { memoryId: memory.id };
}

export async function updateMemoryAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã định danh không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }

  const parsed = createMemorySchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu kỷ niệm không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: existingMedia } = await supabase
    .from("memory_media")
    .select("storage_path")
    .eq("memory_id", parsedId.data);

  const { data: updated, error: updateError } = await supabase
    .from("memories")
    .update({
      chapter_id: parsed.data.chapterId ?? null,
      title: parsed.data.title,
      content: parsed.data.content,
      happened_at: parsed.data.happenedAt,
      location_name: parsed.data.locationName ?? null,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      mood: parsed.data.mood ?? null,
      tags: parsed.data.tags,
      visibility: parsed.data.visibility,
    })
    .eq("id", parsedId.data)
    .select("id");

  if (updateError || !updated || updated.length === 0) {
    return { error: "Không thể cập nhật kỷ niệm hoặc bạn không có quyền sửa." };
  }

  const { error: delMediaError } = await supabase
    .from("memory_media")
    .delete()
    .eq("memory_id", parsedId.data);

  if (delMediaError) {
    return { error: "Không thể cập nhật danh sách ảnh đính kèm." };
  }

  if (parsed.data.media.length > 0) {
    const mediaRows = parsed.data.media.map((m, idx) => ({
      memory_id: parsedId.data,
      media_type: m.mediaType,
      storage_path: m.mediaType === "image" ? m.storagePath ?? null : null,
      external_url: m.mediaType === "video_link" ? m.externalUrl ?? null : null,
      caption: m.caption ?? null,
      sort_order: idx,
    }));

    const { error: insMediaError } = await supabase
      .from("memory_media")
      .insert(mediaRows);

    if (insMediaError) {
      return { error: "Không thể lưu ảnh đính kèm mới." };
    }
  }

  const retainedPaths = new Set(
    parsed.data.media
      .filter((m) => m.mediaType === "image" && m.storagePath)
      .map((m) => m.storagePath!)
  );
  const removedPaths = (existingMedia ?? [])
    .map((r) => r.storage_path)
    .filter((p): p is string => Boolean(p) && !retainedPaths.has(p));

  if (removedPaths.length > 0) {
    const storage = new SupabaseStorageAdapter(supabase);
    await storage.deleteMedia(removedPaths);
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/bucket-map");
  revalidatePath("/archive");
  revalidatePath(`/memories/${parsedId.data}`);
  return {};
}

export async function deleteMemoryAction(id: string): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã định danh không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: mediaRows } = await supabase
    .from("memory_media")
    .select("storage_path")
    .eq("memory_id", parsedId.data);

  const { data: deleted, error } = await supabase
    .from("memories")
    .delete()
    .eq("id", parsedId.data)
    .select("id");

  if (error) return { error: "Không thể xóa kỷ niệm này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  const paths = (mediaRows ?? [])
    .map((r) => r.storage_path)
    .filter((p): p is string => Boolean(p));

  if (paths.length > 0) {
    const storage = new SupabaseStorageAdapter(supabase);
    await storage.deleteMedia(paths);
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/bucket-map");
  revalidatePath("/archive");
  return {};
}
