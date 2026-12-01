import { describe, expect, it } from "vitest";
import { predictNextCareCycle } from "@/modules/her-profile/cycle";

describe("predictNextCareCycle", () => {
  const baseCycle = {
    id: "c1",
    lastPeriodStart: "2026-11-01",
    averageCycleDays: 28,
    averagePeriodDays: 5,
    comfortNotes: "Uống nước gừng ấm",
    visibility: "owner_only" as const,
    updatedBy: "u1",
  };

  it("predicts upcoming cycle within 3 days", () => {
    const res = predictNextCareCycle(baseCycle, "2026-11-27");
    expect(res.nextPeriodStartIso).toBe("2026-11-29");
    expect(res.daysUntilNext).toBe(2);
    expect(res.isCurrentlyInPeriod).toBe(false);
  });

  it("detects active period days", () => {
    const res = predictNextCareCycle(baseCycle, "2026-11-03");
    expect(res.isCurrentlyInPeriod).toBe(true);
    expect(res.currentPeriodDay).toBe(3);
  });

  it("advances across multiple elapsed cycles automatically", () => {
    const res = predictNextCareCycle(baseCycle, "2027-01-22");
    expect(res.nextPeriodStartIso).toBe("2027-01-24");
    expect(res.daysUntilNext).toBe(2);
  });
});
