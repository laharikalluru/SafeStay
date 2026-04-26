"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase-client";

interface AuditEventInput {
  actorId: string;
  actorName: string;
  action: string;
  tableName?: string;
  recordId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
}

/**
 * Inserts a record into the audit_logs table.
 * Fire-and-forget — errors are logged to console only.
 */
export async function logAuditEvent(input: AuditEventInput): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  const { error } = await supabase.from("audit_logs").insert({
    actor_id: input.actorId,
    actor_name: input.actorName,
    action: input.action,
    table_name: input.tableName ?? null,
    record_id: input.recordId ?? null,
    old_values: input.oldValues ?? null,
    new_values: input.newValues ?? null,
  });

  if (error) {
    console.warn("[audit] Failed to log event:", error.message);
  }
}
