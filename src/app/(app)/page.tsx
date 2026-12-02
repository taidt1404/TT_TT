import { DayCountersHero } from "@/components/journey/DayCountersHero";
import { OnboardingCard } from "@/components/journey/OnboardingCard";
import { RemindersPanel } from "@/components/journey/RemindersPanel";
import { RecentMemoriesGrid } from "@/components/memories/RecentMemoriesGrid";
import { getCurrentMember } from "@/modules/auth/actions";
import { listGiftIdeas } from "@/modules/gifts/queries";
import { getHerProfileSnapshot } from "@/modules/her-profile/queries";
import { computeJourneyCounters, getTodayIsoVietnam } from "@/modules/journey/counters";
import { getJourneySnapshot } from "@/modules/journey/queries";
import { listLetters } from "@/modules/letters/queries";
import { listMemories } from "@/modules/memories/queries";

export default async function DashboardPage() {
  const [member, journey, recentMemories, herProfile, giftIdeas, letters] =
    await Promise.all([
      getCurrentMember(),
      getJourneySnapshot(),
      listMemories({ limit: 24 }),
      getHerProfileSnapshot(),
      listGiftIdeas(),
      listLetters(),
    ]);

  const todayIso = getTodayIsoVietnam();
  const { settings, chapters, milestones } = journey;

  const activeChapter =
    chapters.find((c) => c.id === settings?.activeChapterId) ??
    chapters[chapters.length - 1] ??
    null;

  return (
    <div className="space-y-6">
      {!settings && member?.role === "owner" && <OnboardingCard />}

      {settings && (
        <DayCountersHero
          activeChapter={activeChapter}
          counters={computeJourneyCounters(settings, todayIso)}
        />
      )}

      <RemindersPanel
        settings={settings}
        milestones={milestones}
        careCycle={herProfile.careCycle}
        giftIdeas={giftIdeas}
        letters={letters}
        todayIso={todayIso}
      />

      <RecentMemoriesGrid memories={recentMemories} />
    </div>
  );
}
