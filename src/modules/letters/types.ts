import type { PrivacyVisibility } from "@/modules/auth/types";

export type LetterType = "reflection" | "time_capsule";

export interface LetterItem {
  id: string;
  title: string;
  body: string | null;
  letterType: LetterType;
  unlockAt: string | null;
  unlockChapterId: string | null;
  visibility: PrivacyVisibility;
  createdBy: string;
  createdAt: string;
  isLocked: boolean;
}
