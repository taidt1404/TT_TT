export type CoupleRole = "owner" | "partner";

export type PrivacyVisibility = "shared" | "owner_only";

export interface CoupleMember {
  userId: string;
  role: CoupleRole;
  displayName: string;
  avatarPath: string | null;
}
