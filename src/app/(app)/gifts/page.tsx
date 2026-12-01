import { GiftsClient } from "@/components/gifts/GiftsClient";
import { listGiftIdeas } from "@/modules/gifts/queries";
import { getTodayIsoVietnam } from "@/modules/journey/counters";

export default async function GiftsPage() {
  const gifts = await listGiftIdeas();
  const todayIso = getTodayIsoVietnam();

  return <GiftsClient gifts={gifts} todayIso={todayIso} />;
}
