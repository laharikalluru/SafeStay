"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase-client";

type SupabaseClientType = NonNullable<ReturnType<typeof getSupabaseBrowserClient>>;

/** Thin wrapper to get the current user safely — extracted so NotificationBell doesn't need the full auth module */
export async function safeGetUser(supabase: SupabaseClientType) {
  try {
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}
