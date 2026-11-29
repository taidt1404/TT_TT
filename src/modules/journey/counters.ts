import type { CoupleSettings, JourneyCounters, NextMilestoneTarget } from "./types";

const DAY_MS = 86_400_000;
const LOVE_MILESTONES = [100, 200, 300, 365, 500, 730, 1000, 1095, 1461, 1500, 2000, 3000, 3650];

export function getTodayIsoVietnam(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function parseUtcDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDaysIso(iso: string, days: number): string {
  const dt = parseUtcDate(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function daysBetweenCalendarDates(startIso: string, endIso: string): number {
  const diff = Math.round(
    (parseUtcDate(endIso).getTime() - parseUtcDate(startIso).getTime()) / DAY_MS
  );
  return diff >= 0 ? diff + 1 : 0;
}

export function findNextDayMilestone(
  currentDays: number,
  todayIso: string
): NextMilestoneTarget | null {
  const next =
    LOVE_MILESTONES.find((m) => m > currentDays) ??
    Math.ceil((currentDays + 1) / 500) * 500;
  const daysRemaining = next - currentDays;
  return {
    targetDays: next,
    daysRemaining,
    targetDateIso: addDaysIso(todayIso, daysRemaining),
  };
}

export function computeJourneyCounters(
  settings: CoupleSettings,
  todayIso: string
): JourneyCounters {
  const metDays = settings.metDate
    ? daysBetweenCalendarDates(settings.metDate, todayIso)
    : null;
  const datingDays = settings.datingStartDate
    ? daysBetweenCalendarDates(settings.datingStartDate, todayIso)
    : null;
  const engagedDays = settings.engagedDate
    ? daysBetweenCalendarDates(settings.engagedDate, todayIso)
    : null;
  const marriedDays = settings.marriedDate
    ? daysBetweenCalendarDates(settings.marriedDate, todayIso)
    : null;

  return {
    metDays,
    datingDays,
    engagedDays,
    marriedDays,
    nextLoveMilestone:
      datingDays && datingDays > 0
        ? findNextDayMilestone(datingDays, todayIso)
        : null,
  };
}
