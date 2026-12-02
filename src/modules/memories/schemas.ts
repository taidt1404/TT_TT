import { z } from "zod";

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const mediaInputSchema = z
  .object({
    mediaType: z.enum(["image", "video_link"]),
    storagePath: z.string().trim().optional().nullable(),
    externalUrl: z
      .string()
      .trim()
      .url("Link video không hợp lệ.")
      .refine(
        (val) => isSafeHttpUrl(val),
        "Link video phải bắt đầu bằng http:// hoặc https://."
      )
      .optional()
      .nullable(),
    caption: z.string().trim().max(180, "Chú thích tối đa 180 ký tự.").optional().nullable(),
  })
  .refine(
    (m) =>
      (m.mediaType === "image" && Boolean(m.storagePath)) ||
      (m.mediaType === "video_link" && Boolean(m.externalUrl)),
    { message: "Thiếu đường dẫn ảnh hoặc link video." }
  );

export const createMemorySchema = z.object({
  chapterId: z.string().uuid("Chương không hợp lệ.").optional().nullable(),
  title: z.string().trim().min(1, "Vui lòng nhập tiêu đề kỷ niệm."),
  content: z.string().trim().min(1, "Vui lòng viết vài dòng lưu giữ kỷ niệm."),
  happenedAt: z.string().min(1, "Vui lòng chọn thời gian."),
  locationName: z.string().trim().optional().nullable(),
  latitude: z
    .number()
    .finite("Vĩ độ không hợp lệ.")
    .min(-90, "Vĩ độ phải nằm trong khoảng -90 đến 90.")
    .max(90, "Vĩ độ phải nằm trong khoảng -90 đến 90.")
    .optional()
    .nullable(),
  longitude: z
    .number()
    .finite("Kinh độ không hợp lệ.")
    .min(-180, "Kinh độ phải nằm trong khoảng -180 đến 180.")
    .max(180, "Kinh độ phải nằm trong khoảng -180 đến 180.")
    .optional()
    .nullable(),
  mood: z.enum(["happy", "romantic", "cozy", "emotional", "funny"]).optional().nullable(),
  tags: z.array(z.string().trim()).default([]),
  visibility: z.enum(["shared", "owner_only"]).default("shared"),
  media: z.array(mediaInputSchema).default([]),
});
