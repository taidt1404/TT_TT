"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { giftIdeaSchema } from "./schemas";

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
    title: parsed.data.title,
    description: parsed.data.description,
    reference_url: parsed.data.referenceUrl,
    estimated_price: parsed.data.estimatedPrice,
    occasion: parsed.data.occasion,
    planned_date: parsed.data.plannedDate,
    status: parsed.data.status,
    gifted_at: parsed.data.giftedAt,
    her_reaction: parsed.data.herReaction,
    visibility: parsed.data.visibility,
    created_by: user.id,
  });

  if (error) return { error: "Không thể lưu ý tưởng quà tặng." };

  revalidatePath("/");
  revalidatePath("/gifts");
  return {};
}

export async function updateGiftIdeaAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã định danh không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }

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
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      reference_url: parsed.data.referenceUrl,
      estimated_price: parsed.data.estimatedPrice,
      occasion: parsed.data.occasion,
      planned_date: parsed.data.plannedDate,
      status: parsed.data.status,
      gifted_at: parsed.data.giftedAt,
      her_reaction: parsed.data.herReaction,
      visibility: parsed.data.visibility,
    })
    .eq("id", parsedId.data)
    .select("id");

  if (error) return { error: "Không thể cập nhật món quà." };
  if (!updated || updated.length === 0) {
    return { error: "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa." };
  }

  revalidatePath("/");
  revalidatePath("/gifts");
  return {};
}

export async function deleteGiftIdeaAction(id: string): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã định danh không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: deleted, error } = await supabase
    .from("gift_ideas")
    .delete()
    .eq("id", parsedId.data)
    .select("id");

  if (error) return { error: "Không thể xóa món quà này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  revalidatePath("/");
  revalidatePath("/gifts");
  return {};
}
