import { MemoryForm } from "@/components/memories/MemoryForm";
import { getJourneySnapshot } from "@/modules/journey/queries";

export default async function NewMemoryPage() {
  const { settings, chapters } = await getJourneySnapshot();
  return (
    <MemoryForm
      chapters={chapters}
      defaultChapterId={settings?.activeChapterId ?? chapters[chapters.length - 1]?.id ?? null}
    />
  );
}
