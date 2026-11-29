import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Chapter, CoupleSettings, Milestone } from "./types";

export async function getJourneySnapshot(): Promise<{
  settings: CoupleSettings | null;
  chapters: Chapter[];
  milestones: Milestone[];
}> {
  const supabase = await createServerSupabaseClient();

  const [settingsRes, chaptersRes, milestonesRes] = await Promise.all([
    supabase.from("couple_settings").select("*").limit(1).maybeSingle(),
    supabase
      .from("chapters")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("start_date", { ascending: true }),
    supabase
      .from("milestones")
      .select("*")
      .order("event_date", { ascending: false }),
  ]);

  const settings: CoupleSettings | null = settingsRes.data
    ? {
        id: settingsRes.data.id,
        spaceTitle: settingsRes.data.space_title,
        metDate: settingsRes.data.met_date,
        datingStartDate: settingsRes.data.dating_start_date,
        engagedDate: settingsRes.data.engaged_date,
        marriedDate: settingsRes.data.married_date,
        partnerBirthday: settingsRes.data.partner_birthday,
        activeChapterId: settingsRes.data.active_chapter_id,
      }
    : null;

  const chapters: Chapter[] = (chaptersRes.data ?? []).map((row) => ({
    id: row.id,
    stage: row.stage,
    title: row.title,
    subtitle: row.subtitle,
    startDate: row.start_date,
    endDate: row.end_date,
    coverMediaPath: row.cover_media_path,
    sortOrder: row.sort_order,
  }));

  const milestones: Milestone[] = (milestonesRes.data ?? []).map((row) => ({
    id: row.id,
    chapterId: row.chapter_id,
    title: row.title,
    eventDate: row.event_date,
    description: row.description,
    isAnnualRecurring: row.is_annual_recurring,
    visibility: row.visibility,
    createdBy: row.created_by,
  }));

  return { settings, chapters, milestones };
}
