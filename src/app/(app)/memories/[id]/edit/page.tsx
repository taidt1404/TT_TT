import { notFound, redirect } from "next/navigation";
import { MemoryForm } from "@/components/memories/MemoryForm";
import { getCurrentMember } from "@/modules/auth/actions";
import { getJourneySnapshot } from "@/modules/journey/queries";
import { getMemoryById } from "@/modules/memories/queries";

export default async function EditMemoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [member, journey, memory] = await Promise.all([
    getCurrentMember(),
    getJourneySnapshot(),
    getMemoryById(id),
  ]);

  if (!memory) notFound();
  if (!member || (member.role !== "owner" && memory.createdBy !== member.userId)) {
    redirect(`/memories/${id}`);
  }

  return (
    <MemoryForm
      chapters={journey.chapters}
      defaultChapterId={
        journey.settings?.activeChapterId ??
        journey.chapters[journey.chapters.length - 1]?.id ??
        null
      }
      initialMemory={memory}
    />
  );
}
