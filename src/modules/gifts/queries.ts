import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { GiftIdea } from "./types";

export async function listGiftIdeas(): Promise<GiftIdea[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("gift_ideas")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    referenceUrl: row.reference_url,
    estimatedPrice: row.estimated_price,
    occasion: row.occasion,
    plannedDate: row.planned_date,
    status: row.status,
    giftedAt: row.gifted_at,
    herReaction: row.her_reaction,
    visibility: row.visibility,
    createdBy: row.created_by,
  }));
}
