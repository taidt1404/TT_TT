import { ArchiveClient } from "@/components/archive/ArchiveClient";
import { getArchiveSnapshot } from "@/modules/archive/queries";
import { getTodayIsoVietnam } from "@/modules/journey/counters";

export default async function ArchivePage() {
  const snapshot = await getArchiveSnapshot();
  const exportedAtIso = getTodayIsoVietnam();

  return <ArchiveClient snapshot={snapshot} exportedAtIso={exportedAtIso} />;
}
