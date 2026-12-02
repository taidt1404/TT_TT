import type { PrivacyVisibility } from "@/modules/auth/types";

export type ChapterStage =
  | "getting_to_know"
  | "dating"
  | "engaged"
  | "married"
  | "custom";

export interface CoupleSettings {
  id: string;
  spaceTitle: string;
  metDate: string | null;
  datingStartDate: string | null;
  engagedDate: string | null;
  marriedDate: string | null;
  partnerBirthday: string | null;
  activeChapterId: string | null;
}

export interface Chapter {
  id: string;
  stage: ChapterStage;
  title: string;
  subtitle: string | null;
  startDate: string;
  endDate: string | null;
  coverMediaPath: string | null;
  sortOrder: number;
}

export interface Milestone {
  id: string;
  chapterId: string | null;
  title: string;
  eventDate: string;
  description: string | null;
  isAnnualRecurring: boolean;
  visibility: PrivacyVisibility;
  createdBy: string;
}

export interface NextMilestoneTarget {
  targetDays: number;
  daysRemaining: number;
  targetDateIso: string;
}

export interface JourneyCounters {
  metDays: number | null;
  datingDays: number | null;
  engagedDays: number | null;
  marriedDays: number | null;
  nextLoveMilestone: NextMilestoneTarget | null;
}

export interface ReminderItem {
  id: string;
  kind:
    | "birthday"
    | "milestone"
    | "love_days"
    | "care_cycle"
    | "gift_plan"
    | "letter_unlock";
  title: string;
  subtitle: string;
  dateIso: string;
  daysUntil: number;
  visibility: PrivacyVisibility;
}
