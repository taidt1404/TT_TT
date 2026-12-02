import { LettersClient } from "@/components/letters/LettersClient";
import { getTodayIsoVietnam } from "@/modules/journey/counters";
import { getJourneySnapshot } from "@/modules/journey/queries";
import { listLetters } from "@/modules/letters/queries";

export default async function LettersPage() {
  const [letters, journey] = await Promise.all([
    listLetters(),
    getJourneySnapshot(),
  ]);
  const todayIso = getTodayIsoVietnam();

  return (
    <LettersClient
      letters={letters}
      chapters={journey.chapters}
      todayIso={todayIso}
    />
  );
}
