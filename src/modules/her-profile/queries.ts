import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { HerCareCycle, HerProfileItem } from "./types";

export async function getHerProfileSnapshot(): Promise<{
  items: HerProfileItem[];
  careCycle: HerCareCycle | null;
}> {
  const supabase = await createServerSupabaseClient();

  const [itemsRes, cycleRes] = await Promise.all([
    supabase
      .from("her_profile_items")
      .select("*")
      .order("category", { ascending: true })
      .order("updated_at", { ascending: false }),
    supabase
      .from("her_care_cycles")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const items: HerProfileItem[] = (itemsRes.data ?? []).map((row) => ({
    id: row.id,
    category: row.category,
    label: row.label,
    value: row.value,
    notes: row.notes,
    visibility: row.visibility,
    updatedBy: row.updated_by,
  }));

  const careCycle: HerCareCycle | null = cycleRes.data
    ? {
        id: cycleRes.data.id,
        lastPeriodStart: cycleRes.data.last_period_start,
        averageCycleDays: cycleRes.data.average_cycle_days,
        averagePeriodDays: cycleRes.data.average_period_days,
        comfortNotes: cycleRes.data.comfort_notes,
        visibility: cycleRes.data.visibility,
        updatedBy: cycleRes.data.updated_by,
      }
    : null;

  return { items, careCycle };
}
