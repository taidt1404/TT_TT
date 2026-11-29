import { describe, expect, it } from "vitest";
import {
  computeJourneyCounters,
  daysBetweenCalendarDates,
  findNextDayMilestone,
  getTodayIsoVietnam,
} from "@/modules/journey/counters";

describe("journey day counters", () => {
  it("calculates inclusive day counts across leap years", () => {
    expect(daysBetweenCalendarDates("2024-02-28", "2024-03-01")).toBe(3);
    expect(daysBetweenCalendarDates("2026-11-29", "2026-11-29")).toBe(1);
    expect(daysBetweenCalendarDates("2026-11-30", "2026-11-29")).toBe(0);
  });

  it("computes metDays, datingDays, and next milestone target", () => {
    const res = computeJourneyCounters(
      {
        id: "s1",
        spaceTitle: "Hành trình",
        metDate: "2025-01-01",
        datingStartDate: "2025-06-01",
        engagedDate: null,
        marriedDate: null,
        partnerBirthday: "2000-12-10",
        activeChapterId: null,
      },
      "2025-09-08"
    );
    expect(res.datingDays).toBe(100);
    expect(res.metDays).toBe(251);
    expect(res.engagedDays).toBeNull();
    expect(res.marriedDays).toBeNull();
    expect(res.nextLoveMilestone).toEqual({
      targetDays: 200,
      daysRemaining: 100,
      targetDateIso: "2025-12-17",
    });
  });

  it("picks 100, 200, 365, 500, 730, 1000 milestones cleanly", () => {
    expect(findNextDayMilestone(1, "2026-01-01")?.targetDays).toBe(100);
    expect(findNextDayMilestone(365, "2026-01-01")?.targetDays).toBe(500);
    expect(findNextDayMilestone(3650, "2026-01-01")?.targetDays).toBe(4000);
  });

  it("formats Vietnam calendar date in YYYY-MM-DD", () => {
    // 2026-11-29T18:00:00Z is 2026-11-30 01:00 in Asia/Ho_Chi_Minh (UTC+7)
    expect(getTodayIsoVietnam(new Date("2026-11-29T18:00:00Z"))).toBe("2026-11-30");
  });
});
