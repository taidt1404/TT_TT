import { canViewVisibility } from "@/modules/auth/privacy";
import type { CoupleRole } from "@/modules/auth/types";
import type { GiftIdea } from "@/modules/gifts/types";
import { predictNextCareCycle } from "@/modules/her-profile/cycle";
import type { HerCareCycle } from "@/modules/her-profile/types";
import type { LetterItem } from "@/modules/letters/types";
import { computeJourneyCounters, getTodayIsoVietnam } from "./counters";
import type { CoupleSettings, Milestone, ReminderItem } from "./types";

const WINDOW_DAYS = 14;

function parseMonthDay(iso: string): { month: number; day: number } {
  const [, m, d] = iso.split("-").map(Number);
  return { month: m, day: d };
}

function diffDaysSigned(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86_400_000);
}

function nextAnnualOccurrence(originIso: string, todayIso: string): string {
  const todayYear = Number(todayIso.slice(0, 4));
  const { month, day } = parseMonthDay(originIso);
  const pad = (n: number) => String(n).padStart(2, "0");
  const candidate = `${todayYear}-${pad(month)}-${pad(day)}`;
  if (diffDaysSigned(todayIso, candidate) >= 0) return candidate;
  return `${todayYear + 1}-${pad(month)}-${pad(day)}`;
}

export function buildPhase1Reminders(input: {
  settings: CoupleSettings | null;
  milestones: Milestone[];
  careCycle?: HerCareCycle | null;
  giftIdeas?: GiftIdea[];
  letters?: LetterItem[];
  todayIso: string;
  role: CoupleRole;
  curtainEnabled: boolean;
}): ReminderItem[] {
  const {
    settings,
    milestones,
    careCycle,
    giftIdeas,
    letters,
    todayIso,
    role,
    curtainEnabled,
  } = input;
  const reminders: ReminderItem[] = [];

  if (settings?.partnerBirthday) {
    const nextBday = nextAnnualOccurrence(settings.partnerBirthday, todayIso);
    const daysUntil = diffDaysSigned(todayIso, nextBday);
    if (daysUntil >= 0 && daysUntil <= WINDOW_DAYS) {
      reminders.push({
        id: "birthday",
        kind: "birthday",
        title: "Sinh nhật của cô ấy",
        subtitle: daysUntil === 0 ? "Hôm nay là sinh nhật!" : `Còn ${daysUntil} ngày nữa`,
        dateIso: nextBday,
        daysUntil,
        visibility: "shared",
      });
    }
  }

  if (settings) {
    const counters = computeJourneyCounters(settings, todayIso);
    if (
      counters.nextLoveMilestone &&
      counters.nextLoveMilestone.daysRemaining <= WINDOW_DAYS
    ) {
      const target = counters.nextLoveMilestone;
      reminders.push({
        id: `love-days-${target.targetDays}`,
        kind: "love_days",
        title: `Kỷ niệm ${target.targetDays} ngày yêu`,
        subtitle: `Còn ${target.daysRemaining} ngày nữa`,
        dateIso: target.targetDateIso,
        daysUntil: target.daysRemaining,
        visibility: "shared",
      });
    }
  }

  for (const m of milestones) {
    if (!canViewVisibility(role, m.visibility, curtainEnabled)) continue;
    const targetIso = m.isAnnualRecurring
      ? nextAnnualOccurrence(m.eventDate, todayIso)
      : m.eventDate;
    const daysUntil = diffDaysSigned(todayIso, targetIso);
    if (daysUntil >= 0 && daysUntil <= WINDOW_DAYS) {
      reminders.push({
        id: `milestone-${m.id}`,
        kind: "milestone",
        title: m.title,
        subtitle: daysUntil === 0 ? "Diễn ra hôm nay" : `Còn ${daysUntil} ngày nữa`,
        dateIso: targetIso,
        daysUntil,
        visibility: m.visibility,
      });
    }
  }

  if (careCycle && canViewVisibility(role, careCycle.visibility, curtainEnabled)) {
    const forecast = predictNextCareCycle(careCycle, todayIso);
    if (forecast.isCurrentlyInPeriod || forecast.daysUntilNext <= 3) {
      const notesSuffix = careCycle.comfortNotes
        ? ` · ${careCycle.comfortNotes}`
        : "";
      const statusText = forecast.isCurrentlyInPeriod
        ? `Ngày thứ ${forecast.currentPeriodDay}`
        : `Còn ${forecast.daysUntilNext} ngày nữa`;
      reminders.push({
        id: "care-cycle",
        kind: "care_cycle",
        title: forecast.isCurrentlyInPeriod
          ? "Đang trong kỳ chăm sóc"
          : "Sắp tới kỳ chăm sóc cô ấy",
        subtitle: `${statusText}${notesSuffix}`,
        dateIso: forecast.isCurrentlyInPeriod
          ? todayIso
          : forecast.nextPeriodStartIso,
        daysUntil: forecast.isCurrentlyInPeriod ? 0 : forecast.daysUntilNext,
        visibility: careCycle.visibility,
      });
    }
  }

  for (const g of giftIdeas ?? []) {
    if (
      g.status === "planned" &&
      g.plannedDate &&
      canViewVisibility(role, g.visibility, curtainEnabled)
    ) {
      const daysUntil = diffDaysSigned(todayIso, g.plannedDate);
      if (daysUntil >= 0 && daysUntil <= WINDOW_DAYS) {
        reminders.push({
          id: `gift-${g.id}`,
          kind: "gift_plan",
          title: `Quà: ${g.title}`,
          subtitle: `${g.occasion ? `${g.occasion} · ` : ""}${
            daysUntil === 0 ? "Hôm nay" : `Còn ${daysUntil} ngày nữa`
          }`,
          dateIso: g.plannedDate,
          daysUntil,
          visibility: g.visibility,
        });
      }
    }
  }

  for (const letter of letters ?? []) {
    if (
      letter.letterType === "time_capsule" &&
      letter.unlockAt &&
      canViewVisibility(role, letter.visibility, curtainEnabled)
    ) {
      const unlockDate = new Date(letter.unlockAt);
      if (Number.isNaN(unlockDate.getTime())) continue;
      const unlockDateIso = getTodayIsoVietnam(unlockDate);
      const daysUntil = diffDaysSigned(todayIso, unlockDateIso);
      if (daysUntil >= 0 && daysUntil <= WINDOW_DAYS) {
        reminders.push({
          id: `letter-${letter.id}`,
          kind: "letter_unlock",
          title: `Thư hẹn giờ: ${letter.title}`,
          subtitle:
            daysUntil === 0
              ? "Mở khóa hôm nay"
              : `Mở khóa sau ${daysUntil} ngày`,
          dateIso: unlockDateIso,
          daysUntil,
          visibility: letter.visibility,
        });
      }
    }
  }

  return reminders.sort((a, b) => a.daysUntil - b.daysUntil);
}
