"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { CoupleMember } from "./types";

export async function getAuthMemberState(): Promise<{
  isAuthenticated: boolean;
  member: CoupleMember | null;
}> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { isAuthenticated: false, member: null };

  const { data, error } = await supabase
    .from("couple_members")
    .select("user_id, role, display_name, avatar_path")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) return { isAuthenticated: true, member: null };

  return {
    isAuthenticated: true,
    member: {
      userId: data.user_id,
      role: data.role,
      displayName: data.display_name,
      avatarPath: data.avatar_path,
    },
  };
}

export async function getCurrentMember(): Promise<CoupleMember | null> {
  const { member } = await getAuthMemberState();
  return member;
}

export async function signInAction(formData: FormData): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Vui lòng nhập đầy đủ email và mật khẩu." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Email hoặc mật khẩu chưa đúng." };
  }

  redirect("/");
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/login");
}
