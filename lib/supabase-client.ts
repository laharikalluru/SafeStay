"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient() {
  if (browserClient) {
    return browserClient;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const hasPlaceholderValues =
    url?.includes("your-project-ref") || anonKey === "your-anon-key";

  if (!url || !anonKey || hasPlaceholderValues) {
    return null;
  }

  browserClient = createClient(url, anonKey);
  return browserClient;
}
