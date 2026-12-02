"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { bucketItemSchema } from "./schemas";

const uuidSchema = z.string().uuid("Mã định danh không hợp lệ.");

function validateUuid(id: string): { id: string } | { error: string } {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Mã định danh không hợp lệ.",
    };
  }
  return { id: parsed.data };
}

function toBucketRow(data: z.infer<typeof bucketItemSchema>) {
  return {
    title: data.title,
    category: data.category,
    description: data.description,
    target_date: data.targetDate,
    status: data.status,
    completed_at: data.completedAt,
    completed_memory_id: data.completedMemoryId,
    visibility: data.visibility,
  };
}

function revalidateBucketPaths() {
  revalidatePath("/bucket-map");
  revalidatePath("/archive");
}

export async function createBucketItemAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = bucketItemSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Dữ liệu dự định không hợp lệ.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { error } = await supabase.from("bucket_items").insert({
    ...toBucketRow(parsed.data),
    created_by: user.id,
  });

  if (error) return { error: "Không thể lưu dự định." };

  revalidateBucketPaths();
  return {};
}

export async function updateBucketItemAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const idResult = validateUuid(id);
  if ("error" in idResult) return { error: idResult.error };

  const parsed = bucketItemSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Dữ liệu dự định không hợp lệ.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: updated, error } = await supabase
    .from("bucket_items")
    .update(toBucketRow(parsed.data))
    .eq("id", idResult.id)
    .select("id");

  if (error) return { error: "Không thể cập nhật dự định." };
  if (!updated || updated.length === 0) {
    return { error: "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa." };
  }

  revalidateBucketPaths();
  return {};
}

export async function deleteBucketItemAction(
  id: string
): Promise<{ error?: string }> {
  const idResult = validateUuid(id);
  if ("error" in idResult) return { error: idResult.error };

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: deleted, error } = await supabase
    .from("bucket_items")
    .delete()
    .eq("id", idResult.id)
    .select("id");

  if (error) return { error: "Không thể xóa dự định này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  revalidateBucketPaths();
  return {};
}
