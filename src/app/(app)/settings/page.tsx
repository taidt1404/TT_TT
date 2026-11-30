import { SettingsClient } from "@/components/journey/SettingsClient";
import { getJourneySnapshot } from "@/modules/journey/queries";

export default async function SettingsPage() {
  const { settings, chapters } = await getJourneySnapshot();
  return <SettingsClient settings={settings} chapters={chapters} />;
}
