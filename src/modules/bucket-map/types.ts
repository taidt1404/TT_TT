import type { PrivacyVisibility } from "@/modules/auth/types";

export type BucketCategory =
  | "travel"
  | "food"
  | "experience"
  | "before_wedding"
  | "other";

export type BucketStatus = "pending" | "completed";

export interface BucketItem {
  id: string;
  title: string;
  category: BucketCategory;
  description: string | null;
  targetDate: string | null;
  status: BucketStatus;
  completedAt: string | null;
  completedMemoryId: string | null;
  visibility: PrivacyVisibility;
  createdBy: string;
}

export interface MemoryMapPin {
  id: string;
  title: string;
  locationName: string | null;
  latitude: number;
  longitude: number;
  happenedAt: string;
  visibility: PrivacyVisibility;
  coverSignedUrl: string | null;
}
