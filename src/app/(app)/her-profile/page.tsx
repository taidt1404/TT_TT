import { HerProfileClient } from "@/components/her-profile/HerProfileClient";
import { getHerProfileSnapshot } from "@/modules/her-profile/queries";
import { getTodayIsoVietnam } from "@/modules/journey/counters";

export default async function HerProfilePage() {
  const { items, careCycle } = await getHerProfileSnapshot();
  const todayIso = getTodayIsoVietnam();

  return (
    <HerProfileClient
      items={items}
      careCycle={careCycle}
      todayIso={todayIso}
    />
  );
}
