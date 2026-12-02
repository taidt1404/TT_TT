import { describe, expect, it } from "vitest";
import { buildPhase1Reminders } from "@/modules/journey/reminders";

describe("phase 1 14-day reminders", () => {
  const baseSettings = {
    id: "s1",
    spaceTitle: "Chúng mình",
    metDate: "2024-10-01",
    datingStartDate: "2025-12-05",
    engagedDate: null,
    marriedDate: null,
    partnerBirthday: "2001-12-03",
    activeChapterId: null,
  };

  it("surfaces partner birthday and annual recurring milestones within 14 days", () => {
    const items = buildPhase1Reminders({
      settings: baseSettings,
      milestones: [
        {
          id: "m1",
          chapterId: null,
          title: "Ngày tỏ tình",
          eventDate: "2025-12-05",
          description: null,
          isAnnualRecurring: true,
          visibility: "shared",
          createdBy: "u1",
        },
        {
          id: "m2",
          chapterId: null,
          title: "Mua nhẫn bí mật",
          eventDate: "2026-12-02",
          description: null,
          isAnnualRecurring: false,
          visibility: "owner_only",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "owner",
      curtainEnabled: false,
    });

    expect(items.map((i) => i.id)).toContain("birthday");
    expect(items.map((i) => i.id)).toContain("milestone-m1");
    expect(items.map((i) => i.id)).toContain("milestone-m2");
    expect(items.map((i) => i.id)).toContain("love-days-365");
  });

  it("hides owner_only milestones when curtain is on or role is partner", () => {
    const ownerCurtainItems = buildPhase1Reminders({
      settings: baseSettings,
      milestones: [
        {
          id: "m2",
          chapterId: null,
          title: "Mua nhẫn bí mật",
          eventDate: "2026-12-02",
          description: null,
          isAnnualRecurring: false,
          visibility: "owner_only",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "owner",
      curtainEnabled: true,
    });

    expect(ownerCurtainItems.some((i) => i.id === "milestone-m2")).toBe(false);

    const partnerItems = buildPhase1Reminders({
      settings: baseSettings,
      milestones: [
        {
          id: "m2",
          chapterId: null,
          title: "Mua nhẫn bí mật",
          eventDate: "2026-12-02",
          description: null,
          isAnnualRecurring: false,
          visibility: "owner_only",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "partner",
      curtainEnabled: false,
    });

    expect(partnerItems.some((i) => i.id === "milestone-m2")).toBe(false);
  });

  it("surfaces care cycle within 3 days and planned gifts within 14 days for owner when curtain is off", () => {
    const items = buildPhase1Reminders({
      settings: null,
      milestones: [],
      careCycle: {
        id: "c1",
        lastPeriodStart: "2026-11-04",
        averageCycleDays: 28,
        averagePeriodDays: 5,
        comfortNotes: "Chuẩn bị trà gừng ấm",
        visibility: "owner_only",
        updatedBy: "u1",
      },
      giftIdeas: [
        {
          id: "g1",
          title: "Khăn len cashmere",
          description: null,
          referenceUrl: null,
          estimatedPrice: 500000,
          occasion: "Mùa đông",
          plannedDate: "2026-12-05",
          status: "planned",
          giftedAt: null,
          herReaction: null,
          visibility: "owner_only",
          createdBy: "u1",
        },
        {
          id: "g2",
          title: "Quà đã tặng",
          description: null,
          referenceUrl: null,
          estimatedPrice: null,
          occasion: null,
          plannedDate: "2026-12-01",
          status: "gifted",
          giftedAt: "2026-11-20",
          herReaction: null,
          visibility: "shared",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "owner",
      curtainEnabled: false,
    });

    expect(items.some((i) => i.id === "care-cycle" && i.subtitle.includes("Chuẩn bị trà gừng ấm"))).toBe(true);
    expect(items.some((i) => i.id === "gift-g1")).toBe(true);
    expect(items.some((i) => i.id === "gift-g2")).toBe(false);
  });

  it("hides owner_only care cycle and gift plans when curtain is enabled or partner logs in", () => {
    const items = buildPhase1Reminders({
      settings: null,
      milestones: [],
      careCycle: {
        id: "c1",
        lastPeriodStart: "2026-11-04",
        averageCycleDays: 28,
        averagePeriodDays: 5,
        comfortNotes: "Trà gừng",
        visibility: "owner_only",
        updatedBy: "u1",
      },
      giftIdeas: [
        {
          id: "g1",
          title: "Nhẫn bí mật",
          description: null,
          referenceUrl: null,
          estimatedPrice: null,
          occasion: null,
          plannedDate: "2026-12-05",
          status: "planned",
          giftedAt: null,
          herReaction: null,
          visibility: "owner_only",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "owner",
      curtainEnabled: true,
    });

    expect(items).toHaveLength(0);

    const partnerItems = buildPhase1Reminders({
      settings: null,
      milestones: [],
      careCycle: {
        id: "c1",
        lastPeriodStart: "2026-11-04",
        averageCycleDays: 28,
        averagePeriodDays: 5,
        comfortNotes: "Trà gừng",
        visibility: "owner_only",
        updatedBy: "u1",
      },
      giftIdeas: [
        {
          id: "g1",
          title: "Nhẫn bí mật",
          description: null,
          referenceUrl: null,
          estimatedPrice: null,
          occasion: null,
          plannedDate: "2026-12-05",
          status: "planned",
          giftedAt: null,
          herReaction: null,
          visibility: "owner_only",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "partner",
      curtainEnabled: false,
    });

    expect(partnerItems).toHaveLength(0);
  });

  it("surfaces active care cycle period day and today gift plan", () => {
    const items = buildPhase1Reminders({
      settings: null,
      milestones: [],
      careCycle: {
        id: "c1",
        lastPeriodStart: "2026-12-01",
        averageCycleDays: 28,
        averagePeriodDays: 5,
        comfortNotes: null,
        visibility: "shared",
        updatedBy: "u1",
      },
      giftIdeas: [
        {
          id: "g1",
          title: "Hoa tươi",
          description: null,
          referenceUrl: null,
          estimatedPrice: null,
          occasion: null,
          plannedDate: "2026-12-02",
          status: "planned",
          giftedAt: null,
          herReaction: null,
          visibility: "shared",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-12-02",
      role: "partner",
      curtainEnabled: false,
    });

    const cycleItem = items.find((i) => i.id === "care-cycle");
    expect(cycleItem).toMatchObject({
      kind: "care_cycle",
      title: "Đang trong kỳ chăm sóc",
      subtitle: "Ngày thứ 2",
      dateIso: "2026-12-02",
      daysUntil: 0,
      visibility: "shared",
    });

    const giftItem = items.find((i) => i.id === "gift-g1");
    expect(giftItem).toMatchObject({
      kind: "gift_plan",
      title: "Quà: Hoa tươi",
      subtitle: "Hôm nay",
      dateIso: "2026-12-02",
      daysUntil: 0,
      visibility: "shared",
    });
  });

  it("surfaces time_capsule letter_unlock reminders within 0..14 Vietnam calendar days", () => {
    const items = buildPhase1Reminders({
      settings: null,
      milestones: [],
      letters: [
        {
          id: "l1",
          title: "Kỷ niệm 1 năm",
          body: null,
          letterType: "time_capsule",
          unlockAt: "2026-12-02T01:00:00+07:00",
          unlockChapterId: null,
          visibility: "shared",
          createdBy: "u1",
          createdAt: "2026-11-01T00:00:00Z",
          isLocked: true,
        },
        {
          id: "l2",
          title: "Bí mật riêng",
          body: null,
          letterType: "time_capsule",
          unlockAt: "2026-12-02T17:00:00.000Z", // 2026-12-03 00:00 Asia/Ho_Chi_Minh
          unlockChapterId: null,
          visibility: "owner_only",
          createdBy: "u1",
          createdAt: "2026-11-01T00:00:00Z",
          isLocked: true,
        },
        {
          id: "l3",
          title: "Quá hạn 15 ngày",
          body: null,
          letterType: "time_capsule",
          unlockAt: "2026-12-17T08:00:00+07:00",
          unlockChapterId: null,
          visibility: "shared",
          createdBy: "u1",
          createdAt: "2026-11-01T00:00:00Z",
          isLocked: true,
        },
        {
          id: "l4",
          title: "Thư thường",
          body: "Hello",
          letterType: "reflection",
          unlockAt: "2026-12-03T08:00:00+07:00",
          unlockChapterId: null,
          visibility: "shared",
          createdBy: "u1",
          createdAt: "2026-11-01T00:00:00Z",
          isLocked: false,
        },
      ],
      todayIso: "2026-12-02",
      role: "owner",
      curtainEnabled: false,
    });

    expect(items.find((i) => i.id === "letter-l1")).toMatchObject({
      kind: "letter_unlock",
      title: "Thư hẹn giờ: Kỷ niệm 1 năm",
      subtitle: "Mở khóa hôm nay",
      dateIso: "2026-12-02",
      daysUntil: 0,
      visibility: "shared",
    });

    expect(items.find((i) => i.id === "letter-l2")).toMatchObject({
      kind: "letter_unlock",
      title: "Thư hẹn giờ: Bí mật riêng",
      subtitle: "Mở khóa sau 1 ngày",
      dateIso: "2026-12-03",
      daysUntil: 1,
      visibility: "owner_only",
    });

    expect(items.some((i) => i.id === "letter-l3")).toBe(false);
    expect(items.some((i) => i.id === "letter-l4")).toBe(false);
  });

  it("shows shared letter_unlock to partner and hides owner_only when curtain is on or partner logs in", () => {
    const letters = [
      {
        id: "l-shared",
        title: "Thư chung",
        body: null,
        letterType: "time_capsule" as const,
        unlockAt: "2026-12-10T09:00:00+07:00",
        unlockChapterId: null,
        visibility: "shared" as const,
        createdBy: "u1",
        createdAt: "2026-11-01T00:00:00Z",
        isLocked: true,
      },
      {
        id: "l-secret",
        title: "Thư bí mật",
        body: null,
        letterType: "time_capsule" as const,
        unlockAt: "2026-12-05T09:00:00+07:00",
        unlockChapterId: null,
        visibility: "owner_only" as const,
        createdBy: "u1",
        createdAt: "2026-11-01T00:00:00Z",
        isLocked: true,
      },
    ];

    const ownerCurtainItems = buildPhase1Reminders({
      settings: null,
      milestones: [],
      letters,
      todayIso: "2026-12-02",
      role: "owner",
      curtainEnabled: true,
    });
    expect(ownerCurtainItems.map((i) => i.id)).toEqual(["letter-l-shared"]);

    const partnerItems = buildPhase1Reminders({
      settings: null,
      milestones: [],
      letters,
      todayIso: "2026-12-02",
      role: "partner",
      curtainEnabled: false,
    });
    expect(partnerItems.map((i) => i.id)).toEqual(["letter-l-shared"]);
  });
});
