import type { PrivacyVisibility } from "@/modules/auth/types";

export type HerProfileCategory =
  | "food_drink"
  | "sizes_style"
  | "habits"
  | "dislikes_allergies"
  | "care_tips"
  | "secret_notes";

export interface HerProfileItem {
  id: string;
  category: HerProfileCategory;
  label: string;
  value: string;
  notes: string | null;
  visibility: PrivacyVisibility;
  updatedBy: string;
}

export interface HerCareCycle {
  id: string;
  lastPeriodStart: string;
  averageCycleDays: number;
  averagePeriodDays: number;
  comfortNotes: string | null;
  visibility: PrivacyVisibility;
  updatedBy: string;
}

export interface CycleForecast {
  nextPeriodStartIso: string;
  daysUntilNext: number;
  isCurrentlyInPeriod: boolean;
  currentPeriodDay: number | null;
}
