import { describe, expect, it } from "vitest";
import { createMemorySchema, isSafeHttpUrl } from "@/modules/memories/schemas";

describe("createMemorySchema", () => {
  it("accepts valid memory with image and video_link media", () => {
    const res = createMemorySchema.safeParse({
      title: "Buổi cà phê đầu tiên",
      content: "Trời mưa nhẹ, hai đứa ngồi nói chuyện suốt 3 tiếng.",
      happenedAt: "2025-05-12T19:30:00+07:00",
      locationName: "Quán quen đường Nguyễn Du",
      mood: "romantic",
      tags: ["cà phê", "mưa"],
      visibility: "shared",
      media: [
        { mediaType: "image", storagePath: "u1/123.webp", caption: "Ly bạc xỉu" },
        { mediaType: "video_link", externalUrl: "https://youtu.be/dQw4w9WgXcQ", caption: "Clip ngắn" },
      ],
    });
    expect(res.success).toBe(true);
  });

  it("rejects empty title or content", () => {
    const res = createMemorySchema.safeParse({
      title: "",
      content: "",
      happenedAt: "2025-05-12T19:30",
    });
    expect(res.success).toBe(false);
  });

  it("rejects image media missing storagePath and video_link missing externalUrl", () => {
    const missingPath = createMemorySchema.safeParse({
      title: "Kỷ niệm",
      content: "Nội dung",
      happenedAt: "2025-05-12T19:30",
      media: [{ mediaType: "image", caption: "Ảnh thiếu đường dẫn" }],
    });
    expect(missingPath.success).toBe(false);

    const missingUrl = createMemorySchema.safeParse({
      title: "Kỷ niệm",
      content: "Nội dung",
      happenedAt: "2025-05-12T19:30",
      media: [{ mediaType: "video_link" }],
    });
    expect(missingUrl.success).toBe(false);
  });

  it("rejects unsafe video_link URI schemes like javascript:", () => {
    const res = createMemorySchema.safeParse({
      title: "Kỷ niệm",
      content: "Nội dung",
      happenedAt: "2025-05-12T19:30",
      media: [{ mediaType: "video_link", externalUrl: "javascript:alert(1)" }],
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe(
        "Link video phải bắt đầu bằng http:// hoặc https://."
      );
    }
  });

  it("rejects caption over 180 chars and invalid chapterId with Vietnamese errors", () => {
    const longCaption = createMemorySchema.safeParse({
      title: "Kỷ niệm",
      content: "Nội dung",
      happenedAt: "2025-05-12T19:30",
      media: [
        {
          mediaType: "image",
          storagePath: "u1/123.webp",
          caption: "a".repeat(181),
        },
      ],
    });
    expect(longCaption.success).toBe(false);
    if (!longCaption.success) {
      expect(longCaption.error.issues[0]?.message).toBe("Chú thích tối đa 180 ký tự.");
    }

    const badChapter = createMemorySchema.safeParse({
      chapterId: "not-a-uuid",
      title: "Kỷ niệm",
      content: "Nội dung",
      happenedAt: "2025-05-12T19:30",
    });
    expect(badChapter.success).toBe(false);
    if (!badChapter.success) {
      expect(badChapter.error.issues[0]?.message).toBe("Chương không hợp lệ.");
    }
  });

  it("validates latitude [-90, 90] and longitude [-180, 180] ranges", () => {
    const valid = createMemorySchema.safeParse({
      title: "Hồ Gươm",
      content: "Đi dạo cuối tuần",
      happenedAt: "2025-05-12T19:30",
      latitude: 21.028511,
      longitude: 105.854444,
    });
    expect(valid.success).toBe(true);

    const invalidLat = createMemorySchema.safeParse({
      title: "Kỷ niệm",
      content: "Nội dung",
      happenedAt: "2025-05-12T19:30",
      latitude: 95,
      longitude: 105,
    });
    expect(invalidLat.success).toBe(false);

    const invalidLng = createMemorySchema.safeParse({
      title: "Kỷ niệm",
      content: "Nội dung",
      happenedAt: "2025-05-12T19:30",
      latitude: 21,
      longitude: -181,
    });
    expect(invalidLng.success).toBe(false);
  });
});

describe("isSafeHttpUrl", () => {
  it("allows http and https URLs only", () => {
    expect(isSafeHttpUrl("https://youtu.be/abc")).toBe(true);
    expect(isSafeHttpUrl("http://example.com/video")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl("not-a-url")).toBe(false);
  });
});
