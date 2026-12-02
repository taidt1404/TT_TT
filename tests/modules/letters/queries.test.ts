import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Chapter } from "@/modules/journey/types";

const { mockFrom, mockRpc, mockGetJourneySnapshot, mockGetCurrentMember } =
  vi.hoisted(() => ({
    mockFrom: vi.fn(),
    mockRpc: vi.fn(),
    mockGetJourneySnapshot: vi.fn(),
    mockGetCurrentMember: vi.fn(),
  }));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    from: mockFrom,
    rpc: mockRpc,
  })),
}));

vi.mock("@/modules/journey/queries", () => ({
  getJourneySnapshot: mockGetJourneySnapshot,
}));

vi.mock("@/modules/auth/actions", () => ({
  getCurrentMember: mockGetCurrentMember,
}));

import {
  isLetterUnlockedForDisplay,
  listLetters,
} from "@/modules/letters/queries";

const CHAPTERS: Chapter[] = [
  {
    id: "ch-1",
    stage: "dating",
    title: "Yêu nhau",
    subtitle: null,
    startDate: "2025-01-01",
    endDate: null,
    coverMediaPath: null,
    sortOrder: 1,
  },
  {
    id: "ch-2",
    stage: "engaged",
    title: "Đính hôn",
    subtitle: null,
    startDate: "2026-01-01",
    endDate: null,
    coverMediaPath: null,
    sortOrder: 2,
  },
  {
    id: "ch-3",
    stage: "married",
    title: "Về chung nhà",
    subtitle: null,
    startDate: "2027-01-01",
    endDate: null,
    coverMediaPath: null,
    sortOrder: 3,
  },
];

describe("isLetterUnlockedForDisplay", () => {
  it("always unlocks reflection letters", () => {
    expect(
      isLetterUnlockedForDisplay(
        { letterType: "reflection", unlockAt: null, unlockChapterId: null },
        null,
        CHAPTERS,
        Date.parse("2026-06-01T00:00:00Z")
      )
    ).toBe(true);
  });

  it("unlocks time_capsule when unlockAt <= nowMs", () => {
    const now = Date.parse("2026-12-25T09:00:00Z");
    expect(
      isLetterUnlockedForDisplay(
        {
          letterType: "time_capsule",
          unlockAt: "2026-12-25T09:00:00Z",
          unlockChapterId: null,
        },
        null,
        CHAPTERS,
        now
      )
    ).toBe(true);

    expect(
      isLetterUnlockedForDisplay(
        {
          letterType: "time_capsule",
          unlockAt: "2026-12-26T09:00:00Z",
          unlockChapterId: null,
        },
        null,
        CHAPTERS,
        now
      )
    ).toBe(false);
  });

  it("unlocks time_capsule when activeChapter reaches or surpasses unlockChapterId", () => {
    expect(
      isLetterUnlockedForDisplay(
        {
          letterType: "time_capsule",
          unlockAt: null,
          unlockChapterId: "ch-2",
        },
        CHAPTERS[0],
        CHAPTERS,
        Date.parse("2026-06-01T00:00:00Z")
      )
    ).toBe(false);

    expect(
      isLetterUnlockedForDisplay(
        {
          letterType: "time_capsule",
          unlockAt: null,
          unlockChapterId: "ch-2",
        },
        CHAPTERS[1],
        CHAPTERS,
        Date.parse("2026-06-01T00:00:00Z")
      )
    ).toBe(true);

    expect(
      isLetterUnlockedForDisplay(
        {
          letterType: "time_capsule",
          unlockAt: null,
          unlockChapterId: "ch-2",
        },
        CHAPTERS[2],
        CHAPTERS,
        Date.parse("2026-06-01T00:00:00Z")
      )
    ).toBe(true);
  });
});

describe("listLetters", () => {
  beforeEach(() => vi.clearAllMocks());

  it("deduplicates by id preferring letters rows and maps sealed RPC rows with null body", async () => {
    const lettersOrder = vi.fn().mockResolvedValue({
      data: [
        {
          id: "l-1",
          title: "Thư của anh",
          body: "Nội dung đầy đủ",
          letter_type: "time_capsule",
          unlock_at: "2099-01-01T00:00:00Z",
          unlock_chapter_id: null,
          visibility: "shared",
          created_by: "owner-1",
          created_at: "2026-12-01T10:00:00Z",
        },
      ],
      error: null,
    });
    mockFrom.mockReturnValue({
      select: () => ({ order: lettersOrder }),
    });
    mockRpc.mockResolvedValue({
      data: [
        {
          id: "l-1",
          title: "Thư của anh",
          letter_type: "time_capsule",
          unlock_at: "2099-01-01T00:00:00Z",
          unlock_chapter_id: null,
          visibility: "shared",
          created_by: "owner-1",
          created_at: "2026-12-01T10:00:00Z",
        },
        {
          id: "l-2",
          title: "Bức thư bí mật",
          letter_type: "time_capsule",
          unlock_at: "2099-02-01T00:00:00Z",
          unlock_chapter_id: null,
          visibility: "shared",
          created_by: "partner-1",
          created_at: "2026-12-02T10:00:00Z",
        },
      ],
      error: null,
    });
    mockGetJourneySnapshot.mockResolvedValue({
      settings: { activeChapterId: "ch-1" },
      chapters: CHAPTERS,
      milestones: [],
    });
    mockGetCurrentMember.mockResolvedValue({
      userId: "owner-1",
      role: "owner",
      displayName: "Anh",
      avatarPath: null,
    });

    const result = await listLetters();

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      id: "l-2",
      title: "Bức thư bí mật",
      body: null,
      letterType: "time_capsule",
      unlockAt: "2099-02-01T00:00:00Z",
      unlockChapterId: null,
      visibility: "shared",
      createdBy: "partner-1",
      createdAt: "2026-12-02T10:00:00Z",
      isLocked: true,
    });
    expect(result[1]).toEqual({
      id: "l-1",
      title: "Thư của anh",
      body: "Nội dung đầy đủ",
      letterType: "time_capsule",
      unlockAt: "2099-01-01T00:00:00Z",
      unlockChapterId: null,
      visibility: "shared",
      createdBy: "owner-1",
      createdAt: "2026-12-01T10:00:00Z",
      isLocked: true,
    });
  });

  it("redacts body to null for owner when viewing a partner-authored locked time_capsule while keeping owner's own locked body", async () => {
    const lettersOrder = vi.fn().mockResolvedValue({
      data: [
        {
          id: "l-owner",
          title: "Thư của anh",
          body: "Bí mật anh viết cho em",
          letter_type: "time_capsule",
          unlock_at: "2099-01-01T00:00:00Z",
          unlock_chapter_id: null,
          visibility: "shared",
          created_by: "owner-1",
          created_at: "2026-12-01T10:00:00Z",
        },
        {
          id: "l-partner",
          title: "Thư bí mật của em",
          body: "Nội dung em chưa muốn anh đọc sớm",
          letter_type: "time_capsule",
          unlock_at: "2099-02-01T00:00:00Z",
          unlock_chapter_id: null,
          visibility: "shared",
          created_by: "partner-1",
          created_at: "2026-12-02T10:00:00Z",
        },
      ],
      error: null,
    });
    mockFrom.mockReturnValue({
      select: () => ({ order: lettersOrder }),
    });
    mockRpc.mockResolvedValue({ data: [], error: null });
    mockGetJourneySnapshot.mockResolvedValue({
      settings: { activeChapterId: "ch-1" },
      chapters: CHAPTERS,
      milestones: [],
    });
    mockGetCurrentMember.mockResolvedValue({
      userId: "owner-1",
      role: "owner",
      displayName: "Anh",
      avatarPath: null,
    });

    const result = await listLetters();

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      id: "l-partner",
      title: "Thư bí mật của em",
      body: null,
      letterType: "time_capsule",
      unlockAt: "2099-02-01T00:00:00Z",
      unlockChapterId: null,
      visibility: "shared",
      createdBy: "partner-1",
      createdAt: "2026-12-02T10:00:00Z",
      isLocked: true,
    });
    expect(result[1]).toEqual({
      id: "l-owner",
      title: "Thư của anh",
      body: "Bí mật anh viết cho em",
      letterType: "time_capsule",
      unlockAt: "2099-01-01T00:00:00Z",
      unlockChapterId: null,
      visibility: "shared",
      createdBy: "owner-1",
      createdAt: "2026-12-01T10:00:00Z",
      isLocked: true,
    });
  });
});
