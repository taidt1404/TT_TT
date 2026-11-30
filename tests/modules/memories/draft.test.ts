import { beforeEach, describe, expect, it } from "vitest";
import { clearMemoryDraft, loadMemoryDraft, saveMemoryDraft } from "@/modules/memories/draft";

describe("memory draft persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves, loads, and clears draft cleanly", () => {
    saveMemoryDraft({
      title: "Đi dạo Hồ Tây",
      content: "Gió mát cực kỳ",
      happenedAt: "2026-11-29T20:00",
      locationName: "Hồ Tây",
      mood: "cozy",
      visibility: "shared",
      chapterId: null,
      updatedAt: 1000,
    });

    const loaded = loadMemoryDraft();
    expect(loaded?.title).toBe("Đi dạo Hồ Tây");
    expect(loaded?.content).toBe("Gió mát cực kỳ");

    clearMemoryDraft();
    expect(loadMemoryDraft()).toBeNull();
  });

  it("returns null when stored draft is invalid JSON", () => {
    window.localStorage.setItem("draft_memory", "{invalid-json");
    expect(loadMemoryDraft()).toBeNull();
  });
});
