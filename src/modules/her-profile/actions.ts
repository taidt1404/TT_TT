"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { herCareCycleSchema, herProfileItemSchema } from "./schemas";

const uuidSchema = z.string().uuid("Mã định danh không hợp lệ.");

function validateUuid(id: string): { id?: string; error?: string } {
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }
  return { id: parsedId.data };
}

function toProfileItemRow(
  data: z.infer<typeof herProfileItemSchema>,
  userId: string
) {
  return {
    category: data.category,
    label: data.label,
    value: data.value,
    notes: data.notes,
    visibility: data.visibility,
    updated_by: userId,
  };
}

export async function createProfileItemAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = herProfileItemSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu hồ sơ không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { error } = await supabase
    .from("her_profile_items")
    .insert(toProfileItemRow(parsed.data, user.id));

  if (error) return { error: "Không thể lưu mục hồ sơ (kiểm tra quyền truy cập)." };

  revalidatePath("/her-profile");
  revalidatePath("/archive");
  return {};
}

export async function updateProfileItemAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const idCheck = validateUuid(id);
  if (!idCheck.id) return { error: idCheck.error };

  const parsed = herProfileItemSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu hồ sơ không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: updated, error } = await supabase
    .from("her_profile_items")
    .update(toProfileItemRow(parsed.data, user.id))
    .eq("id", idCheck.id)
    .select("id");

  if (error) return { error: "Không thể cập nhật mục hồ sơ." };
  if (!updated || updated.length === 0) {
    return { error: "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa." };
  }

  revalidatePath("/her-profile");
  revalidatePath("/archive");
  return {};
}

export async function deleteProfileItemAction(id: string): Promise<{ error?: string }> {
  const idCheck = validateUuid(id);
  if (!idCheck.id) return { error: idCheck.error };

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: deleted, error } = await supabase
    .from("her_profile_items")
    .delete()
    .eq("id", idCheck.id)
    .select("id");

  if (error) return { error: "Không thể xóa mục này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  revalidatePath("/her-profile");
  revalidatePath("/archive");
  return {};
}

export async function saveCareCycleAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = herCareCycleSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu chu kỳ không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: existing } = await supabase
    .from("her_care_cycles")
    .select("id")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const row = {
    last_period_start: parsed.data.lastPeriodStart,
    average_cycle_days: parsed.data.averageCycleDays,
    average_period_days: parsed.data.averagePeriodDays,
    comfort_notes: parsed.data.comfortNotes ?? null,
    visibility: parsed.data.visibility,
    updated_by: user.id,
  };

  if (existing) {
    const { data: updated, error } = await supabase
      .from("her_care_cycles")
      .update(row)
      .eq("id", existing.id)
      .select("id");

    if (error || !updated || updated.length === 0) {
      return { error: "Không thể lưu thông tin chu kỳ (chỉ chủ sở hữu mới có quyền)." };
    }
  } else {
    const { error } = await supabase.from("her_care_cycles").insert(row);
    if (error) {
      return { error: "Không thể lưu thông tin chu kỳ (chỉ chủ sở hữu mới có quyền)." };
    }
  }

  revalidatePath("/");
  revalidatePath("/her-profile");
  revalidatePath("/archive");
  return {};
}
