import type { PrivacyVisibility } from "@/modules/auth/types";

export type MemoryMood = "happy" | "romantic" | "cozy" | "emotional" | "funny";

export interface MemoryMedia {
  id: string;
  memoryId: string;
  mediaType: "image" | "video_link";
  storagePath: string | null;
  signedUrl: string | null;
  externalUrl: string | null;
  caption: string | null;
  sortOrder: number;
}

export interface Memory {
  id: string;
  chapterId: string | null;
  title: string;
  content: string;
  happenedAt: string;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  mood: MemoryMood | null;
  tags: string[];
  visibility: PrivacyVisibility;
  createdBy: string;
}

export interface MemoryWithMedia extends Memory {
  media: MemoryMedia[];
}

export interface MemoryDraft {
  userId: string;
  title: string;
  content: string;
  happenedAt: string;
  locationName: string;
  latitude?: string;
  longitude?: string;
  mood: MemoryMood | "";
  visibility: PrivacyVisibility;
  chapterId: string | null;
  updatedAt: number;
}
