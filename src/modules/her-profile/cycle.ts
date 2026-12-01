import { addDaysIso } from "@/modules/journey/counters";
import type { CycleForecast, HerCareCycle } from "./types";

function diffDaysSigned(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86_400_000);
}

export function predictNextCareCycle(
  cycle: HerCareCycle,
  todayIso: string
): CycleForecast {
  const elapsed = diffDaysSigned(cycle.lastPeriodStart, todayIso);
  if (elapsed < 0) {
    return {
      nextPeriodStartIso: cycle.lastPeriodStart,
      daysUntilNext: Math.abs(elapsed),
      isCurrentlyInPeriod: false,
      currentPeriodDay: null,
    };
  }

  const cycleIndex = Math.floor(elapsed / cycle.averageCycleDays);
  const currentCycleStartIso = addDaysIso(
    cycle.lastPeriodStart,
    cycleIndex * cycle.averageCycleDays
  );
  const dayInCycle = diffDaysSigned(currentCycleStartIso, todayIso) + 1;
  const isCurrentlyInPeriod = dayInCycle <= cycle.averagePeriodDays;

  const nextPeriodStartIso = addDaysIso(
    currentCycleStartIso,
    cycle.averageCycleDays
  );
  const daysUntilNext = diffDaysSigned(todayIso, nextPeriodStartIso);

  return {
    nextPeriodStartIso,
    daysUntilNext,
    isCurrentlyInPeriod,
    currentPeriodDay: isCurrentlyInPeriod ? dayInCycle : null,
  };
}
