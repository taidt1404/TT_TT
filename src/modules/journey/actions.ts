"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { chapterSchema, coupleSettingsSchema, milestoneSchema } from "./schemas";

export async function saveCoupleSettingsAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = coupleSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("couple_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  const row = {
    space_title: parsed.data.spaceTitle,
    met_date: parsed.data.metDate,
    dating_start_date: parsed.data.datingStartDate,
    engaged_date: parsed.data.engagedDate,
    married_date: parsed.data.marriedDate,
    partner_birthday: parsed.data.partnerBirthday,
    active_chapter_id: parsed.data.activeChapterId ?? null,
  };

  const { error } = existing
    ? await supabase.from("couple_settings").update(row).eq("id", existing.id)
    : await supabase.from("couple_settings").insert(row);

  if (error) return { error: "Không thể lưu cài đặt hành trình." };

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/settings");
  revalidatePath("/letters");
  revalidatePath("/archive");
  return {};
}

export async function createChapterAction(
  payload: unknown
): Promise<{ error?: string; chapterId?: string }> {
  const parsed = chapterSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu chương không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const { count } = await supabase
    .from("chapters")
    .select("id", { count: "exact", head: true });

  const { data, error } = await supabase
    .from("chapters")
    .insert({
      stage: parsed.data.stage,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle ?? null,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate,
      sort_order: count ?? 0,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: "Không thể tạo Chương mới (chỉ chủ sở hữu mới có quyền)." };
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/settings");
  revalidatePath("/letters");
  revalidatePath("/archive");
  return { chapterId: data.id };
}

export async function updateChapterAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã chương không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã chương không hợp lệ." };
  }

  const parsed = chapterSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu chương không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: updated, error } = await supabase
    .from("chapters")
    .update({
      stage: parsed.data.stage,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle ?? null,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate,
    })
    .eq("id", parsedId.data)
    .select("id");

  if (error || !updated || updated.length === 0) {
    return { error: "Không thể cập nhật Chương (chỉ chủ sở hữu mới có quyền)." };
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/settings");
  revalidatePath("/letters");
  revalidatePath("/archive");
  return {};
}

export async function setActiveChapterAction(
  chapterId: string
): Promise<{ error?: string }> {
  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("couple_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  if (!existing) return { error: "Vui lòng thiết lập hành trình trước." };

  const { error } = await supabase
    .from("couple_settings")
    .update({ active_chapter_id: chapterId })
    .eq("id", existing.id);

  if (error) return { error: "Không thể cập nhật Chương hiện tại." };
  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/settings");
  revalidatePath("/letters");
  revalidatePath("/archive");
  return {};
}

export async function createMilestoneAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = milestoneSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu cột mốc không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { error } = await supabase.from("milestones").insert({
    chapter_id: parsed.data.chapterId ?? null,
    title: parsed.data.title,
    event_date: parsed.data.eventDate,
    description: parsed.data.description ?? null,
    is_annual_recurring: parsed.data.isAnnualRecurring,
    visibility: parsed.data.visibility,
    created_by: user.id,
  });

  if (error) return { error: "Không thể tạo cột mốc." };

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/archive");
  return {};
}

export async function deleteMilestoneAction(id: string): Promise<{ error?: string }> {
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
    .from("milestones")
    .delete()
    .eq("id", parsedId.data)
    .select("id");

  if (error) return { error: "Không thể xóa cột mốc này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/archive");
  return {};
}
