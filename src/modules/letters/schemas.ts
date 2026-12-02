import { z } from "zod";

const ISO_DATE_OR_DATETIME_RE =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:[zZ]|[+-]\d{2}:?\d{2})?)?$/;

const uuidValidator = z.string().uuid();

function isValidUnlockDate(value: string): boolean {
  const match = ISO_DATE_OR_DATETIME_RE.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    utcCheck.getUTCFullYear() !== year ||
    utcCheck.getUTCMonth() !== month - 1 ||
    utcCheck.getUTCDate() !== day
  ) {
    return false;
  }

  if (match[4] !== undefined) {
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = match[6] !== undefined ? Number(match[6]) : 0;
    if (hour > 23 || minute > 59 || second > 59) {
      return false;
    }
  }

  return !Number.isNaN(Date.parse(value));
}

export const letterSchema = z
  .object({
    title: z.string().trim().min(1, "Vui lòng nhập tiêu đề thư."),
    body: z.string().trim().min(1, "Vui lòng viết nội dung thư."),
    letterType: z.enum(["reflection", "time_capsule"]).default("reflection"),
    unlockAt: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null))
      .refine((v) => v === null || isValidUnlockDate(v), {
        message: "Thời gian mở thư không hợp lệ.",
      }),
    unlockChapterId: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null))
      .refine((v) => v === null || uuidValidator.safeParse(v).success, {
        message: "Chương mở khóa không hợp lệ.",
      }),
    visibility: z.enum(["shared", "owner_only"]).default("owner_only"),
  })
  .refine(
    (data) =>
      data.letterType !== "time_capsule" ||
      Boolean(data.unlockAt || data.unlockChapterId),
    {
      message: "Thư hẹn giờ cần chọn ngày mở hoặc Chương mở khóa.",
      path: ["unlockAt"],
    }
  );
