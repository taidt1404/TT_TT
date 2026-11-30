import { TimelineView } from "@/components/journey/TimelineView";
import { getJourneySnapshot } from "@/modules/journey/queries";
import { listMemories } from "@/modules/memories/queries";

export default async function TimelinePage() {
  const [journey, memories] = await Promise.all([
    getJourneySnapshot(),
    listMemories(),
  ]);

  return (
    <TimelineView
      chapters={journey.chapters}
      milestones={journey.milestones}
      memories={memories}
    />
  );
}
