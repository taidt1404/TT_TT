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
});
