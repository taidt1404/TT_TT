import { describe, expect, it } from "vitest";
import { chapterSchema, coupleSettingsSchema, milestoneSchema } from "@/modules/journey/schemas";

describe("journey schemas", () => {
  it("validates Vietnamese error when title is blank", () => {
    const res = chapterSchema.safeParse({
      stage: "dating",
      title: "",
      startDate: "2025-06-01",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe("Vui lòng nhập tên Chương.");
    }
  });

  it("accepts valid couple settings and milestone", () => {
    expect(
      coupleSettingsSchema.safeParse({
        spaceTitle: "Hai đứa mình",
        metDate: "2024-09-01",
        datingStartDate: "2025-01-01",
      }).success
    ).toBe(true);

    expect(
      milestoneSchema.safeParse({
        title: "Chuyến đi Đà Lạt",
        eventDate: "2025-08-15",
        isAnnualRecurring: false,
        visibility: "shared",
      }).success
    ).toBe(true);
  });

  it("normalizes empty optional dates to null and rejects invalid date format", () => {
    const parsed = coupleSettingsSchema.safeParse({
      spaceTitle: "Hai đứa mình",
      metDate: "",
      datingStartDate: null,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.metDate).toBeNull();
      expect(parsed.data.datingStartDate).toBeNull();
    }

    const invalid = coupleSettingsSchema.safeParse({
      spaceTitle: "Hai đứa mình",
      metDate: "01/09/2024",
    });
    expect(invalid.success).toBe(false);
  });
});
