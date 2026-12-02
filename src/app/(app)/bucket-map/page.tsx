import { BucketMapClient } from "@/components/bucket-map/BucketMapClient";
import { listBucketItems } from "@/modules/bucket-map/queries";
import { getTodayIsoVietnam } from "@/modules/journey/counters";
import { listMemories } from "@/modules/memories/queries";

export default async function BucketMapPage() {
  const [items, memories] = await Promise.all([
    listBucketItems(),
    listMemories(),
  ]);
  const todayIso = getTodayIsoVietnam();

  return (
    <BucketMapClient
      items={items}
      memories={memories}
      todayIso={todayIso}
    />
  );
}
