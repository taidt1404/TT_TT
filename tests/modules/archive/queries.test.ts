import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetJourneySnapshot,
  mockListMemories,
  mockGetHerProfileSnapshot,
  mockListGiftIdeas,
  mockListLetters,
  mockListBucketItems,
} = vi.hoisted(() => ({
  mockGetJourneySnapshot: vi.fn(),
  mockListMemories: vi.fn(),
  mockGetHerProfileSnapshot: vi.fn(),
  mockListGiftIdeas: vi.fn(),
  mockListLetters: vi.fn(),
  mockListBucketItems: vi.fn(),
}));

vi.mock("@/modules/journey/queries", () => ({
  getJourneySnapshot: mockGetJourneySnapshot,
}));
vi.mock("@/modules/memories/queries", () => ({
  listMemories: mockListMemories,
}));
vi.mock("@/modules/her-profile/queries", () => ({
  getHerProfileSnapshot: mockGetHerProfileSnapshot,
}));
vi.mock("@/modules/gifts/queries", () => ({
  listGiftIdeas: mockListGiftIdeas,
}));
vi.mock("@/modules/letters/queries", () => ({
  listLetters: mockListLetters,
}));
vi.mock("@/modules/bucket-map/queries", () => ({
  listBucketItems: mockListBucketItems,
}));

import { getArchiveSnapshot } from "@/modules/archive/queries";

describe("getArchiveSnapshot", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches all domain snapshots in parallel and returns a unified ArchiveSnapshot", async () => {
    mockGetJourneySnapshot.mockResolvedValue({
      settings: {
        id: "s1",
        spaceTitle: "Chúng Mình",
        metDate: "2024-01-01",
        datingStartDate: "2024-02-01",
        engagedDate: null,
        marriedDate: null,
        partnerBirthday: null,
        activeChapterId: null,
      },
      chapters: [{ id: "ch1", stage: "dating", title: "Yêu", subtitle: null, startDate: "2024-02-01", endDate: null, coverMediaPath: null, sortOrder: 1 }],
      milestones: [],
    });
    mockListMemories.mockResolvedValue([{ id: "m1" }]);
    mockGetHerProfileSnapshot.mockResolvedValue({
      items: [{ id: "hp1" }],
      careCycle: { id: "cc1" },
    });
    mockListGiftIdeas.mockResolvedValue([{ id: "g1" }]);
    mockListLetters.mockResolvedValue([{ id: "l1" }]);
    mockListBucketItems.mockResolvedValue([{ id: "b1" }]);

    const snapshot = await getArchiveSnapshot();

    expect(mockGetJourneySnapshot).toHaveBeenCalledTimes(1);
    expect(mockListMemories).toHaveBeenCalledTimes(1);
    expect(mockGetHerProfileSnapshot).toHaveBeenCalledTimes(1);
    expect(mockListGiftIdeas).toHaveBeenCalledTimes(1);
    expect(mockListLetters).toHaveBeenCalledTimes(1);
    expect(mockListBucketItems).toHaveBeenCalledTimes(1);

    expect(snapshot.settings?.spaceTitle).toBe("Chúng Mình");
    expect(snapshot.chapters).toHaveLength(1);
    expect(snapshot.memories).toHaveLength(1);
    expect(snapshot.herProfileItems).toHaveLength(1);
    expect(snapshot.careCycle).toEqual({ id: "cc1" });
    expect(snapshot.giftIdeas).toHaveLength(1);
    expect(snapshot.letters).toHaveLength(1);
    expect(snapshot.bucketItems).toHaveLength(1);
  });
});
