import type { CoupleRole } from "@/modules/auth/types";
import type { BucketItem } from "@/modules/bucket-map/types";
import type { GiftIdea } from "@/modules/gifts/types";
import type { HerCareCycle, HerProfileItem } from "@/modules/her-profile/types";
import type { Chapter, CoupleSettings, Milestone } from "@/modules/journey/types";
import type { LetterItem } from "@/modules/letters/types";
import type { MemoryWithMedia } from "@/modules/memories/types";

export interface ArchiveSnapshot {
  settings: CoupleSettings | null;
  chapters: Chapter[];
  milestones: Milestone[];
  memories: MemoryWithMedia[];
  herProfileItems: HerProfileItem[];
  careCycle: HerCareCycle | null;
  giftIdeas: GiftIdea[];
  letters: LetterItem[];
  bucketItems: BucketItem[];
}

export interface BuildArchiveBundleInput extends ArchiveSnapshot {
  role: CoupleRole;
  curtainEnabled: boolean;
  exportedAt?: string;
}

export interface CoupleArchiveBundle {
  exportedAt: string;
  spaceTitle: string;
  settings: CoupleSettings | null;
  chapters: Chapter[];
  milestones: Milestone[];
  memories: MemoryWithMedia[];
  herProfileItems: HerProfileItem[];
  careCycle: HerCareCycle | null;
  giftIdeas: GiftIdea[];
  letters: LetterItem[];
  bucketItems: BucketItem[];
}
