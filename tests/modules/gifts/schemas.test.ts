import { describe, expect, it } from "vitest";
import { giftIdeaSchema } from "@/modules/gifts/schemas";

describe("giftIdeaSchema", () => {
  it("accepts valid planned gift with https referenceUrl", () => {
    const res = giftIdeaSchema.safeParse({
      title: "Son Dior 999",
      referenceUrl: "https://example.com/dior",
      estimatedPrice: 950000,
      occasion: "Sinh nhật",
      plannedDate: "2026-12-10",
      status: "planned",
      visibility: "owner_only",
    });
    expect(res.success).toBe(true);
  });

  it("rejects javascript: referenceUrl and negative prices", () => {
    const badUrl = giftIdeaSchema.safeParse({
      title: "Quà",
      referenceUrl: "javascript:alert(1)",
    });
    expect(badUrl.success).toBe(false);

    const badPrice = giftIdeaSchema.safeParse({
      title: "Quà",
      estimatedPrice: -1000,
    });
    expect(badPrice.success).toBe(false);
  });
});
