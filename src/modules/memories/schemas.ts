import { z } from "zod";

export const mediaInputSchema = z
  .object({
    mediaType: z.enum(["image", "video_link"]),
    storagePath: z.string().trim().optional().nullable(),
    externalUrl: z.string().trim().url("Link video không hợp lệ.").optional().nullable(),
    caption: z.string().trim().max(180).optional().nullable(),
  })
  .refine(
    (m) =>
      (m.mediaType === "image" && Boolean(m.storagePath)) ||
      (m.mediaType === "video_link" && Boolean(m.externalUrl)),
    { message: "Thiếu đường dẫn ảnh hoặc link video." }
  );

export const createMemorySchema = z.object({
  chapterId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1, "Vui lòng nhập tiêu đề kỷ niệm."),
  content: z.string().trim().min(1, "Vui lòng viết vài dòng lưu giữ kỷ niệm."),
  happenedAt: z.string().min(1, "Vui lòng chọn thời gian."),
  locationName: z.string().trim().optional().nullable(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  mood: z.enum(["happy", "romantic", "cozy", "emotional", "funny"]).optional().nullable(),
  tags: z.array(z.string().trim()).default([]),
  visibility: z.enum(["shared", "owner_only"]).default("shared"),
  media: z.array(mediaInputSchema).default([]),
});
