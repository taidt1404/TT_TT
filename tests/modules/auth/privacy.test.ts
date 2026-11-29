import { describe, expect, it } from "vitest";
import { canViewVisibility, filterByPrivacyCurtain } from "@/modules/auth/privacy";

describe("privacy visibility & curtain", () => {
  it("allows owner to see owner_only when curtain is off", () => {
    expect(canViewVisibility("owner", "owner_only", false)).toBe(true);
    expect(canViewVisibility("owner", "shared", false)).toBe(true);
  });

  it("hides owner_only from owner when privacy curtain is enabled", () => {
    expect(canViewVisibility("owner", "owner_only", true)).toBe(false);
    expect(canViewVisibility("owner", "shared", true)).toBe(true);
  });

  it("never allows partner to view owner_only regardless of curtain", () => {
    expect(canViewVisibility("partner", "owner_only", false)).toBe(false);
    expect(canViewVisibility("partner", "owner_only", true)).toBe(false);
    expect(canViewVisibility("partner", "shared", false)).toBe(true);
  });

  it("filters item arrays cleanly", () => {
    const items = [
      { id: "1", visibility: "shared" as const },
      { id: "2", visibility: "owner_only" as const },
    ];
    expect(filterByPrivacyCurtain(items, "owner", false)).toHaveLength(2);
    expect(filterByPrivacyCurtain(items, "owner", true).map((x) => x.id)).toEqual(["1"]);
    expect(filterByPrivacyCurtain(items, "partner", false).map((x) => x.id)).toEqual(["1"]);
  });
});
