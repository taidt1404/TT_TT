import { describe, expect, it } from "vitest";
import { bucketItemSchema } from "@/modules/bucket-map/schemas";

const VALID_MEMORY_UUID = "11111111-1111-4111-8111-111111111111";

describe("bucketItemSchema", () => {
  it("applies defaults and normalizes empty strings to null", () => {
    const res = bucketItemSchema.safeParse({
      title: "  Đi Đà Lạt cùng nhau  ",
      description: "   ",
      targetDate: "",
      completedAt: "",
      completedMemoryId: "",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toEqual({
        title: "Đi Đà Lạt cùng nhau",
        category: "experience",
        description: null,
        targetDate: null,
        status: "pending",
        completedAt: null,
        completedMemoryId: null,
        visibility: "shared",
      });
    }
  });

  it("rejects blank title with Vietnamese message", () => {
    for (const title of ["", "   "]) {
      const res = bucketItemSchema.safeParse({ title });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe("Vui lòng nhập tên dự định.");
      }
    }
  });

  it("accepts valid completed item with completedMemoryId and completedAt", () => {
    const res = bucketItemSchema.safeParse({
      title: "Ngắm bình minh ở Hội An",
      category: "travel",
      description: "Chuyến đi đầu tiên của hai đứa.",
      targetDate: "2026-08-15",
      status: "completed",
      completedAt: "2026-08-16",
      completedMemoryId: VALID_MEMORY_UUID,
      visibility: "owner_only",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toEqual({
        title: "Ngắm bình minh ở Hội An",
        category: "travel",
        description: "Chuyến đi đầu tiên của hai đứa.",
        targetDate: "2026-08-15",
        status: "completed",
        completedAt: "2026-08-16",
        completedMemoryId: VALID_MEMORY_UUID,
        visibility: "owner_only",
      });
    }
  });

  it("rejects invalid completedMemoryId with Vietnamese message", () => {
    const res = bucketItemSchema.safeParse({
      title: "Chụp ảnh cưới",
      category: "before_wedding",
      status: "completed",
      completedMemoryId: "not-a-uuid",
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe(
        "Mã kỷ niệm liên kết không hợp lệ."
      );
    }
  });

  it("rejects description over 500 chars and invalid dates with Vietnamese messages", () => {
    const tooLong = bucketItemSchema.safeParse({
      title: "Dự định dài",
      description: "a".repeat(501),
    });
    expect(tooLong.success).toBe(false);
    if (!tooLong.success) {
      expect(tooLong.error.issues[0]?.message).toBe("Mô tả tối đa 500 ký tự.");
    }

    for (const badDate of ["not-a-date", "2026-02-30", "15/08/2026"]) {
      const badTarget = bucketItemSchema.safeParse({
        title: "Đi ăn tối",
        category: "food",
        targetDate: badDate,
      });
      expect(badTarget.success).toBe(false);
      if (!badTarget.success) {
        expect(badTarget.error.issues[0]?.message).toBe("Ngày không hợp lệ.");
      }

      const badCompleted = bucketItemSchema.safeParse({
        title: "Đi ăn tối",
        category: "other",
        status: "completed",
        completedAt: badDate,
      });
      expect(badCompleted.success).toBe(false);
      if (!badCompleted.success) {
        expect(badCompleted.error.issues[0]?.message).toBe("Ngày không hợp lệ.");
      }
    }
  });
});
