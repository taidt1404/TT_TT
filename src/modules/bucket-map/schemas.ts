import { z } from "zod";

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const uuidValidator = z.string().uuid();

function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcCheck = new Date(Date.UTC(year, month - 1, day));

  return (
    utcCheck.getUTCFullYear() === year &&
    utcCheck.getUTCMonth() === month - 1 &&
    utcCheck.getUTCDate() === day
  );
}

const optionalIsoDate = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || isValidIsoDate(v), {
    message: "Ngày không hợp lệ.",
  });

export const bucketItemSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên dự định."),
  category: z
    .enum(["travel", "food", "experience", "before_wedding", "other"])
    .default("experience"),
  description: z
    .string()
    .trim()
    .max(500, "Mô tả tối đa 500 ký tự.")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  targetDate: optionalIsoDate,
  status: z.enum(["pending", "completed"]).default("pending"),
  completedAt: optionalIsoDate,
  completedMemoryId: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => v === null || uuidValidator.safeParse(v).success, {
      message: "Mã kỷ niệm liên kết không hợp lệ.",
    }),
  visibility: z.enum(["shared", "owner_only"]).default("shared"),
});
