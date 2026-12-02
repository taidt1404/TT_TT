"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { giftIdeaSchema } from "./schemas";

const uuidSchema = z.string().uuid("Mã định danh không hợp lệ.");

function validateUuid(id: string): { id: string } | { error: string } {
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }
  return { id: parsed.data };
}

function toGiftRow(data: z.infer<typeof giftIdeaSchema>) {
  return {
    title: data.title,
    description: data.description,
    reference_url: data.referenceUrl,
    estimated_price: data.estimatedPrice,
    occasion: data.occasion,
    planned_date: data.plannedDate,
    status: data.status,
    gifted_at: data.giftedAt,
    her_reaction: data.herReaction,
    visibility: data.visibility,
  };
}

function revalidateGiftPaths() {
  revalidatePath("/");
  revalidatePath("/gifts");
  revalidatePath("/archive");
}

export async function createGiftIdeaAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = giftIdeaSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu quà tặng không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { error } = await supabase.from("gift_ideas").insert({
    ...toGiftRow(parsed.data),
    created_by: user.id,
  });

  if (error) return { error: "Không thể lưu ý tưởng quà tặng." };

  revalidateGiftPaths();
  return {};
}

export async function updateGiftIdeaAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const idResult = validateUuid(id);
  if ("error" in idResult) return { error: idResult.error };

  const parsed = giftIdeaSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu quà tặng không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: updated, error } = await supabase
    .from("gift_ideas")
    .update(toGiftRow(parsed.data))
    .eq("id", idResult.id)
    .select("id");

  if (error) return { error: "Không thể cập nhật món quà." };
  if (!updated || updated.length === 0) {
    return { error: "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa." };
  }

  revalidateGiftPaths();
  return {};
}

export async function deleteGiftIdeaAction(id: string): Promise<{ error?: string }> {
  const idResult = validateUuid(id);
  if ("error" in idResult) return { error: idResult.error };

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: deleted, error } = await supabase
    .from("gift_ideas")
    .delete()
    .eq("id", idResult.id)
    .select("id");

  if (error) return { error: "Không thể xóa món quà này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  revalidateGiftPaths();
  return {};
}
