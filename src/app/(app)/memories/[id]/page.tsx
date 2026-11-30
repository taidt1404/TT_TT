import { notFound } from "next/navigation";
import { MemoryDetailClient } from "@/components/memories/MemoryDetailClient";
import { getMemoryById } from "@/modules/memories/queries";

export default async function MemoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const memory = await getMemoryById(id);
  if (!memory) notFound();

  return <MemoryDetailClient memory={memory} />;
}
