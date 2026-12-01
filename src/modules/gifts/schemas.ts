import { z } from "zod";
import { isSafeHttpUrl } from "@/modules/memories/schemas";

const optionalIsoDate = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: "Ngày phải đúng định dạng YYYY-MM-DD.",
  });

export const giftIdeaSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên món quà."),
  description: z
    .string()
    .trim()
    .max(500, "Mô tả tối đa 500 ký tự.")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  referenceUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => v === null || isSafeHttpUrl(v), {
      message: "Link tham khảo phải bắt đầu bằng http:// hoặc https://.",
    }),
  estimatedPrice: z
    .union([z.coerce.number().int().min(0, "Giá dự kiến không được âm."), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  occasion: z
    .string()
    .trim()
    .max(100, "Tên dịp tặng tối đa 100 ký tự.")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  plannedDate: optionalIsoDate,
  status: z.enum(["wishlist", "planned", "gifted"]).default("wishlist"),
  giftedAt: optionalIsoDate,
  herReaction: z
    .string()
    .trim()
    .max(500, "Ghi chú cảm xúc tối đa 500 ký tự.")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  visibility: z.enum(["shared", "owner_only"]).default("owner_only"),
});
