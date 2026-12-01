import { z } from "zod";
import type { PrivacyVisibility } from "@/modules/auth/types";
import type { HerProfileCategory } from "./types";

const SECRET_CATEGORIES: ReadonlySet<HerProfileCategory> = new Set([
  "care_tips",
  "secret_notes",
]);

export function defaultVisibilityForCategory(
  category: HerProfileCategory
): PrivacyVisibility {
  return SECRET_CATEGORIES.has(category) ? "owner_only" : "shared";
}

export const herProfileItemSchema = z
  .object({
    category: z.enum([
      "food_drink",
      "sizes_style",
      "habits",
      "dislikes_allergies",
      "care_tips",
      "secret_notes",
    ]),
    label: z.string().trim().min(1, "Vui lòng nhập tên mục (vd: Trà sữa, Size giày)."),
    value: z.string().trim().min(1, "Vui lòng nhập nội dung chi tiết."),
    notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự.").optional().nullable(),
    visibility: z.enum(["shared", "owner_only"]).optional(),
  })
  .transform((data) => ({
    ...data,
    notes: data.notes && data.notes.length > 0 ? data.notes : null,
    visibility: SECRET_CATEGORIES.has(data.category)
      ? ("owner_only" as const)
      : (data.visibility ?? "shared"),
  }));

export const herCareCycleSchema = z.object({
  lastPeriodStart: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày bắt đầu chu kỳ gần nhất không hợp lệ."),
  averageCycleDays: z.coerce
    .number()
    .int()
    .min(18, "Độ dài chu kỳ trung bình từ 18 đến 45 ngày.")
    .max(45, "Độ dài chu kỳ trung bình từ 18 đến 45 ngày."),
  averagePeriodDays: z.coerce
    .number()
    .int()
    .min(2, "Số ngày hành kinh từ 2 đến 10 ngày.")
    .max(10, "Số ngày hành kinh từ 2 đến 10 ngày."),
  comfortNotes: z.string().trim().max(500, "Ghi chú chăm sóc tối đa 500 ký tự.").optional().nullable(),
  visibility: z.enum(["shared", "owner_only"]).default("owner_only"),
});
