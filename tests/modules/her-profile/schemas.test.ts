import { describe, expect, it } from "vitest";
import {
  defaultVisibilityForCategory,
  herCareCycleSchema,
  herProfileItemSchema,
} from "@/modules/her-profile/schemas";

describe("her-profile schemas", () => {
  it("defaults care_tips and secret_notes to owner_only", () => {
    expect(defaultVisibilityForCategory("care_tips")).toBe("owner_only");
    expect(defaultVisibilityForCategory("secret_notes")).toBe("owner_only");
    expect(defaultVisibilityForCategory("food_drink")).toBe("shared");
  });

  it("forces owner_only if care_tips/secret_notes are submitted without visibility or with shared", () => {
    const parsed = herProfileItemSchema.safeParse({
      category: "care_tips",
      label: "Khi giận",
      value: "Ôm trước, nói nhẹ nhàng",
      visibility: "shared",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.visibility).toBe("owner_only");
    }
  });

  it("validates cycle ranges in Vietnamese", () => {
    const bad = herCareCycleSchema.safeParse({
      lastPeriodStart: "2026-11-10",
      averageCycleDays: 10,
      averagePeriodDays: 5,
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.error.issues[0]?.message).toContain("18");
    }
  });
});
