import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentMember } from "@/modules/auth/actions";
import type { PrivacyVisibility } from "@/modules/auth/types";
import { getJourneySnapshot } from "@/modules/journey/queries";
import type { Chapter } from "@/modules/journey/types";
import type { LetterItem, LetterType } from "./types";

interface LetterRow {
  id: string;
  title: string;
  body: string;
  letter_type: LetterType;
  unlock_at: string | null;
  unlock_chapter_id: string | null;
  visibility: PrivacyVisibility;
  created_by: string;
  created_at: string;
}

interface SealedLetterMetadataRow {
  id: string;
  title: string;
  letter_type: LetterType;
  unlock_at: string | null;
  unlock_chapter_id: string | null;
  visibility: PrivacyVisibility;
  created_by: string;
  created_at: string;
}

export function isLetterUnlockedForDisplay(
  letter: Pick<LetterItem, "letterType" | "unlockAt" | "unlockChapterId">,
  activeChapter: Chapter | null | undefined,
  chapters: Chapter[],
  nowMs: number = Date.now()
): boolean {
  if (letter.letterType === "reflection") {
    return true;
  }

  if (letter.unlockAt) {
    const unlockMs = Date.parse(letter.unlockAt);
    if (!Number.isNaN(unlockMs) && unlockMs <= nowMs) {
      return true;
    }
  }

  if (letter.unlockChapterId && activeChapter) {
    const targetChapter = chapters.find(
      (chapter) => chapter.id === letter.unlockChapterId
    );
    if (
      targetChapter &&
      (activeChapter.id === targetChapter.id ||
        activeChapter.sortOrder > targetChapter.sortOrder)
    ) {
      return true;
    }
  }

  return false;
}

export async function listLetters(): Promise<LetterItem[]> {
  const supabase = await createServerSupabaseClient();

  const [lettersRes, sealedRes, journey, member] = await Promise.all([
    supabase
      .from("letters")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.rpc("get_sealed_letters_metadata"),
    getJourneySnapshot(),
    getCurrentMember(),
  ]);

  const activeChapter = journey.settings?.activeChapterId
    ? journey.chapters.find(
        (chapter) => chapter.id === journey.settings?.activeChapterId
      ) ?? null
    : null;
  const nowMs = Date.now();

  const byId = new Map<string, LetterItem>();

  for (const row of (lettersRes.data ?? []) as LetterRow[]) {
    const unlocked = isLetterUnlockedForDisplay(
      {
        letterType: row.letter_type,
        unlockAt: row.unlock_at,
        unlockChapterId: row.unlock_chapter_id,
      },
      activeChapter,
      journey.chapters,
      nowMs
    );
    const isPartnerReadingOtherUnlocked =
      member?.role === "partner" && row.created_by !== member.userId;
    const isLocked = isPartnerReadingOtherUnlocked ? false : !unlocked;
    const shouldRedactBody = isLocked && row.created_by !== member?.userId;

    byId.set(row.id, {
      id: row.id,
      title: row.title,
      body: shouldRedactBody ? null : row.body,
      letterType: row.letter_type,
      unlockAt: row.unlock_at,
      unlockChapterId: row.unlock_chapter_id,
      visibility: row.visibility,
      createdBy: row.created_by,
      createdAt: row.created_at,
      isLocked,
    });
  }

  for (const row of (sealedRes.data ?? []) as SealedLetterMetadataRow[]) {
    if (byId.has(row.id)) continue;

    byId.set(row.id, {
      id: row.id,
      title: row.title,
      body: null,
      letterType: row.letter_type,
      unlockAt: row.unlock_at,
      unlockChapterId: row.unlock_chapter_id,
      visibility: row.visibility,
      createdBy: row.created_by,
      createdAt: row.created_at,
      isLocked: true,
    });
  }

  return Array.from(byId.values()).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}
