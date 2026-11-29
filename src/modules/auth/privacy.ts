import type { CoupleRole, PrivacyVisibility } from "./types";

export function canViewVisibility(
  role: CoupleRole,
  visibility: PrivacyVisibility,
  curtainEnabled: boolean
): boolean {
  if (visibility === "shared") return true;
  if (role !== "owner") return false;
  return !curtainEnabled;
}

export function filterByPrivacyCurtain<
  T extends { visibility: PrivacyVisibility }
>(items: T[], role: CoupleRole, curtainEnabled: boolean): T[] {
  return items.filter((item) =>
    canViewVisibility(role, item.visibility, curtainEnabled)
  );
}
