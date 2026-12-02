import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { PrivacyVisibility } from "@/modules/auth/types";
import type { BucketCategory, BucketItem, BucketStatus } from "./types";

interface BucketItemRow {
  id: string;
  title: string;
  category: BucketCategory;
  description: string | null;
  target_date: string | null;
  status: BucketStatus;
  completed_at: string | null;
  completed_memory_id: string | null;
  visibility: PrivacyVisibility;
  created_by: string;
  created_at: string;
}

export async function listBucketItems(): Promise<BucketItem[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("bucket_items")
    .select("*")
    .order("status", { ascending: false })
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return (data as BucketItemRow[])
    .sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === "pending" ? -1 : 1;
      }
      return Date.parse(b.created_at) - Date.parse(a.created_at);
    })
    .map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      description: row.description,
      targetDate: row.target_date,
      status: row.status,
      completedAt: row.completed_at,
      completedMemoryId: row.completed_memory_id,
      visibility: row.visibility,
      createdBy: row.created_by,
    }));
}
