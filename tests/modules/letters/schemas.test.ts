import { describe, expect, it } from "vitest";
import { letterSchema } from "@/modules/letters/schemas";

const VALID_CHAPTER_UUID = "11111111-1111-4111-8111-111111111111";

describe("letterSchema", () => {
  it("accepts reflection letter with empty or missing unlockAt and unlockChapterId", () => {
    const res = letterSchema.safeParse({
      title: "Gửi em ngày mưa",
      body: "Hôm nay anh nhớ em nhiều.",
      unlockAt: "",
      unlockChapterId: "",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toEqual({
        title: "Gửi em ngày mưa",
        body: "Hôm nay anh nhớ em nhiều.",
        letterType: "reflection",
        unlockAt: null,
        unlockChapterId: null,
        visibility: "owner_only",
      });
    }
  });

  it("rejects time_capsule when both unlockAt and unlockChapterId are missing or empty", () => {
    for (const payload of [
      {
        title: "Thư tương lai",
        body: "Hẹn gặp lại.",
        letterType: "time_capsule",
      },
      {
        title: "Thư tương lai",
        body: "Hẹn gặp lại.",
        letterType: "time_capsule",
        unlockAt: "",
        unlockChapterId: "   ",
      },
    ]) {
      const res = letterSchema.safeParse(payload);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe(
          "Thư hẹn giờ cần chọn ngày mở hoặc Chương mở khóa."
        );
      }
    }
  });

  it("accepts time_capsule with valid unlockAt formats or valid UUID unlockChapterId", () => {
    for (const unlockAt of [
      "2026-12-25T09:00",
      "2026-12-25T09:00:00.000Z",
      "2026-12-25",
    ]) {
      const res = letterSchema.safeParse({
        title: "Giáng sinh 2026",
        body: "Chúc em Giáng sinh an lành.",
        letterType: "time_capsule",
        unlockAt,
        visibility: "shared",
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.unlockAt).toBe(unlockAt);
        expect(res.data.unlockChapterId).toBeNull();
        expect(res.data.visibility).toBe("shared");
      }
    }

    const byChapter = letterSchema.safeParse({
      title: "Ngày về chung nhà",
      body: "Mở khi sang chương mới.",
      letterType: "time_capsule",
      unlockChapterId: VALID_CHAPTER_UUID,
      visibility: "shared",
    });
    expect(byChapter.success).toBe(true);
    if (byChapter.success) {
      expect(byChapter.data.unlockChapterId).toBe(VALID_CHAPTER_UUID);
      expect(byChapter.data.unlockAt).toBeNull();
    }
  });

  it("rejects empty title, empty body, invalid unlockAt, and invalid unlockChapterId with Vietnamese messages", () => {
    const missingTitle = letterSchema.safeParse({
      title: "   ",
      body: "Nội dung",
    });
    expect(missingTitle.success).toBe(false);
    if (!missingTitle.success) {
      expect(missingTitle.error.issues[0]?.message).toBe(
        "Vui lòng nhập tiêu đề thư."
      );
    }

    const missingBody = letterSchema.safeParse({
      title: "Tiêu đề",
      body: "",
    });
    expect(missingBody.success).toBe(false);
    if (!missingBody.success) {
      expect(missingBody.error.issues[0]?.message).toBe(
        "Vui lòng viết nội dung thư."
      );
    }

    for (const badDate of ["not-a-date", "2026-02-30", "123"]) {
      const res = letterSchema.safeParse({
        title: "Thư",
        body: "Nội dung",
        letterType: "time_capsule",
        unlockAt: badDate,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe(
          "Thời gian mở thư không hợp lệ."
        );
      }
    }

    const badChapter = letterSchema.safeParse({
      title: "Thư",
      body: "Nội dung",
      letterType: "time_capsule",
      unlockChapterId: "not-a-uuid",
    });
    expect(badChapter.success).toBe(false);
    if (!badChapter.success) {
      expect(badChapter.error.issues[0]?.message).toBe(
        "Chương mở khóa không hợp lệ."
      );
    }
  });
});
