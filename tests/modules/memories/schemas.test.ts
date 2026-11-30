import { describe, expect, it } from "vitest";
import { createMemorySchema } from "@/modules/memories/schemas";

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
});
