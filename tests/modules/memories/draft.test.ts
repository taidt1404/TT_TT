import { beforeEach, describe, expect, it } from "vitest";
import { clearMemoryDraft, loadMemoryDraft, saveMemoryDraft } from "@/modules/memories/draft";

describe("memory draft persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves, loads, and clears draft cleanly", () => {
    saveMemoryDraft({
      userId: "user-1",
      title: "Đi dạo Hồ Tây",
      content: "Gió mát cực kỳ",
      happenedAt: "2026-11-29T20:00",
      locationName: "Hồ Tây",
      mood: "cozy",
      visibility: "shared",
      chapterId: null,
      updatedAt: 1000,
    });

    const loaded = loadMemoryDraft("user-1");
    expect(loaded?.title).toBe("Đi dạo Hồ Tây");
    expect(loaded?.content).toBe("Gió mát cực kỳ");

    clearMemoryDraft();
    expect(loadMemoryDraft("user-1")).toBeNull();
  });

  it("ignores and clears draft belonging to another user or missing userId", () => {
    saveMemoryDraft({
      userId: "owner-1",
      title: "Bí mật riêng",
      content: "Quà sinh nhật",
      happenedAt: "2026-11-29T20:00",
      locationName: "",
      mood: "romantic",
      visibility: "owner_only",
      chapterId: null,
      updatedAt: 2000,
    });

    expect(loadMemoryDraft("partner-2")).toBeNull();
    expect(window.localStorage.getItem("draft_memory")).toBeNull();

    window.localStorage.setItem(
      "draft_memory",
      JSON.stringify({ title: "Legacy draft", content: "No userId" })
    );
    expect(loadMemoryDraft("partner-2")).toBeNull();
    expect(window.localStorage.getItem("draft_memory")).toBeNull();
  });

  it("returns null when stored draft is invalid JSON", () => {
    window.localStorage.setItem("draft_memory", "{invalid-json");
    expect(loadMemoryDraft("user-1")).toBeNull();
  });
});
