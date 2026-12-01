import type { PrivacyVisibility } from "@/modules/auth/types";

export type GiftStatus = "wishlist" | "planned" | "gifted";

export interface GiftIdea {
  id: string;
  title: string;
  description: string | null;
  referenceUrl: string | null;
  estimatedPrice: number | null;
  occasion: string | null;
  plannedDate: string | null;
  status: GiftStatus;
  giftedAt: string | null;
  herReaction: string | null;
  visibility: PrivacyVisibility;
  createdBy: string;
}
