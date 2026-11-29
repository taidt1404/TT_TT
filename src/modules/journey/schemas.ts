import { z } from "zod";

const optionalIsoDate = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: "Ngày phải đúng định dạng YYYY-MM-DD.",
  });

export const coupleSettingsSchema = z.object({
  spaceTitle: z.string().trim().min(1, "Vui lòng đặt tên không gian cặp đôi."),
  metDate: optionalIsoDate,
  datingStartDate: optionalIsoDate,
  engagedDate: optionalIsoDate,
  marriedDate: optionalIsoDate,
  partnerBirthday: optionalIsoDate,
  activeChapterId: z.string().uuid().optional().nullable(),
});

export const chapterSchema = z.object({
  stage: z.enum([
    "getting_to_know",
    "dating",
    "engaged",
    "married",
    "custom",
  ]),
  title: z.string().trim().min(1, "Vui lòng nhập tên Chương."),
  subtitle: z.string().trim().optional().nullable(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày bắt đầu không hợp lệ."),
  endDate: optionalIsoDate,
});

export const milestoneSchema = z.object({
  chapterId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1, "Vui lòng nhập tên cột mốc."),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày diễn ra không hợp lệ."),
  description: z.string().trim().optional().nullable(),
  isAnnualRecurring: z.boolean().default(false),
  visibility: z.enum(["shared", "owner_only"]).default("shared"),
});
