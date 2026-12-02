import { listBucketItems } from "@/modules/bucket-map/queries";
import { listGiftIdeas } from "@/modules/gifts/queries";
import { getHerProfileSnapshot } from "@/modules/her-profile/queries";
import { getJourneySnapshot } from "@/modules/journey/queries";
import { listLetters } from "@/modules/letters/queries";
import { listMemories } from "@/modules/memories/queries";
import type { ArchiveSnapshot } from "./types";

/**
 * Fetches all domain snapshots in parallel so the archive view can build
 * privacy-aware JSON bundles and printable keepsake HTML client-side or server-side.
 */
export async function getArchiveSnapshot(): Promise<ArchiveSnapshot> {
  const [journey, memories, herProfile, giftIdeas, letters, bucketItems] =
    await Promise.all([
      getJourneySnapshot(),
      listMemories(),
      getHerProfileSnapshot(),
      listGiftIdeas(),
      listLetters(),
      listBucketItems(),
    ]);

  return {
    settings: journey.settings,
    chapters: journey.chapters,
    milestones: journey.milestones,
    memories,
    herProfileItems: herProfile.items,
    careCycle: herProfile.careCycle,
    giftIdeas,
    letters,
    bucketItems,
  };
}
