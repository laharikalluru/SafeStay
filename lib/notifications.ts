"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import type { NotificationType } from "@/lib/types";

interface NotificationInput {
  userId: string;
  title: string;
  message?: string;
  type: NotificationType;
  link?: string;
}

/**
 * Inserts a single notification into the notifications table.
 * Fire-and-forget — errors logged to console only.
 */
export async function createNotification(input: NotificationInput): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  const { error } = await supabase.from("notifications").insert({
    user_id: input.userId,
    title: input.title,
    message: input.message ?? null,
    type: input.type,
    link: input.link ?? null,
    read: false,
  });

  if (error) {
    console.warn("[notifications] Failed to insert notification:", error.message);
  }
}

/**
 * Inserts notifications for multiple users (e.g., broadcast to all wardens).
 */
export async function createNotificationsForAll(
  userIds: string[],
  input: Omit<NotificationInput, "userId">
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || userIds.length === 0) return;

  const rows = userIds.map((userId) => ({
    user_id: userId,
    title: input.title,
    message: input.message ?? null,
    type: input.type,
    link: input.link ?? null,
    read: false,
  }));

  const { error } = await supabase.from("notifications").insert(rows);

  if (error) {
    console.warn("[notifications] Failed to insert batch notifications:", error.message);
  }
}

/**
 * Notifies all active wardens assigned to a specific block.
 * Used when a student submits SOS, complaint, or health report.
 */
export async function notifyBlockWardens(
  blockId: string,
  input: Omit<NotificationInput, "userId">
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !blockId) return;

  try {
    const { data: wardens, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "warden")
      .eq("block_id", blockId)
      .eq("status", "active");

    if (error || !wardens || wardens.length === 0) return;

    const rows = (wardens as { id: string }[]).map((w) => ({
      user_id: w.id,
      title: input.title,
      message: input.message ?? null,
      type: input.type,
      link: input.link ?? null,
      read: false,
    }));

    const { error: insertError } = await supabase.from("notifications").insert(rows);
    if (insertError) {
      console.warn("[notifications] Failed to notify wardens:", insertError.message);
    }
  } catch (err) {
    console.warn("[notifications] notifyBlockWardens error:", err);
  }
}

/**
 * Notifies all active students in a specific block.
 * Used when a warden sends an emergency broadcast.
 */
export async function notifyBlockStudents(
  blockId: string,
  input: Omit<NotificationInput, "userId">
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase || !blockId) return;

  try {
    const { data: students, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "student")
      .eq("block_id", blockId)
      .eq("status", "active");

    if (error || !students || students.length === 0) return;

    const rows = (students as { id: string }[]).map((s) => ({
      user_id: s.id,
      title: input.title,
      message: input.message ?? null,
      type: input.type,
      link: input.link ?? null,
      read: false,
    }));

    const { error: insertError } = await supabase.from("notifications").insert(rows);
    if (insertError) {
      console.warn("[notifications] Failed to notify students:", insertError.message);
    }
  } catch (err) {
    console.warn("[notifications] notifyBlockStudents error:", err);
  }
}
