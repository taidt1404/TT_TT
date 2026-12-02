"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { letterSchema } from "./schemas";

const uuidSchema = z.string().uuid("Mã định danh không hợp lệ.");

function validateUuid(id: string): { id: string } | { error: string } {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }
  return { id: parsed.data };
}

function toLetterRow(data: z.infer<typeof letterSchema>) {
  return {
    title: data.title,
    body: data.body,
    letter_type: data.letterType,
    unlock_at: data.unlockAt,
    unlock_chapter_id: data.unlockChapterId,
    visibility: data.visibility,
  };
}

function revalidateLetterPaths() {
  revalidatePath("/");
  revalidatePath("/letters");
  revalidatePath("/archive");
}

export async function createLetterAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = letterSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu thư không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { error } = await supabase.from("letters").insert({
    ...toLetterRow(parsed.data),
    created_by: user.id,
  });

  if (error) return { error: "Không thể lưu bức thư." };

  revalidateLetterPaths();
  return {};
}

export async function updateLetterAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const idResult = validateUuid(id);
  if ("error" in idResult) return { error: idResult.error };

  const parsed = letterSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu thư không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: updated, error } = await supabase
    .from("letters")
    .update(toLetterRow(parsed.data))
    .eq("id", idResult.id)
    .select("id");

  if (error) return { error: "Không thể cập nhật bức thư." };
  if (!updated || updated.length === 0) {
    return { error: "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa." };
  }

  revalidateLetterPaths();
  return {};
}

export async function deleteLetterAction(id: string): Promise<{ error?: string }> {
  const idResult = validateUuid(id);
  if ("error" in idResult) return { error: idResult.error };

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: deleted, error } = await supabase
    .from("letters")
    .delete()
    .eq("id", idResult.id)
    .select("id");

  if (error) return { error: "Không thể xóa bức thư này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  revalidateLetterPaths();
  return {};
}
