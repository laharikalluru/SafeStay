"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import { notifyBlockWardens, notifyBlockStudents } from "@/lib/notifications";
import type {
  Announcement,
  AnnouncementPriority,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  EmergencyAlert,
  EmergencyAlertSource,
  EmergencyAlertStatus,
  EmergencyAlertType,
  EmergencyType,
  Feedback,
  FeedbackCategory,
  HealthIssueType,
  HealthReport,
  Outpass,
  OutpassStatus,
  Visitor,
  VisitorStatus,
} from "@/lib/types";

type ComplaintRow = {
  id: string;
  user_id: string;
  block_id: string | null;
  user_name: string | null;
  room_number: string | null;
  category: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  is_anonymous: boolean;
  response: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
};

type AnnouncementRow = {
  id: string;
  created_by: string;
  block_id: string | null;
  created_by_name: string;
  title: string;
  content: string;
  type: string;
  priority: string;
  is_pinned: boolean;
  expires_at: string | null;
  created_at: string;
};

type OutpassRow = {
  id: string;
  user_id: string;
  block_id: string | null;
  user_name: string;
  room_number: string;
  destination: string;
  purpose: string;
  departure_date: string;
  departure_time: string;
  return_date: string;
  return_time: string;
  emergency_contact: string;
  parent_phone: string | null;
  status: string;
  remarks: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
};

function client() {
  return getSupabaseBrowserClient();
}

type SupabaseErr = { message?: string; code?: string; details?: string };

async function safeGetUser(supabase: NonNullable<ReturnType<typeof client>>) {
  try {
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}

type CurrentProfileContext = {
  role: UserRole | null;
  blockId: string | null;
  roomId: string | null;
  status: string | null;
};

async function fetchCurrentProfileContext(
  supabase: NonNullable<ReturnType<typeof client>>,
  userId: string
): Promise<CurrentProfileContext | null> {
  try {
    const { data } = await supabase
      .from("profiles")
      .select("role, block_id, room_id, status")
      .eq("id", userId)
      .maybeSingle();
    if (!data) return null;
    const row = data as { role?: UserRole | null; block_id?: string | null; room_id?: string | null; status?: string | null };
    return {
      role: row.role ?? null,
      blockId: row.block_id ?? null,
      roomId: row.room_id ?? null,
      status: row.status ?? null,
    };
  } catch {
    return null;
  }
}

/** True when the table truly is missing — not every Postgres error that mentions "relation". */
function isTableMissingError(error: SupabaseErr, tableName: string): boolean {
  const msg = `${error.message ?? ""} ${error.details ?? ""}`;
  if (error.code === "42P01") return true;
  if (error.code === "PGRST205") return true;
  const safe = tableName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`${safe}.*does not exist|does not exist.*${safe}`, "i").test(msg)) return true;
  if (new RegExp(`Could not find the table[^.]*${safe}`, "i").test(msg)) return true;
  return false;
}

function isMissingColumnError(error: SupabaseErr, columnName: string): boolean {
  const msg = `${error.message ?? ""} ${error.details ?? ""}`;
  const safe = columnName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (error.code === "42703") return true;
  if (new RegExp(`column[^.]*${safe}[^.]*does not exist`, "i").test(msg)) return true;
  if (new RegExp(`Could not find the '${safe}' column`, "i").test(msg)) return true;
  return false;
}

async function withMissingBlockIdFallback<T>(
  runWithBlockId: () => Promise<T>,
  runWithoutBlockId: () => Promise<T>
): Promise<T> {
  try {
    return await runWithBlockId();
  } catch {
    return await runWithoutBlockId();
  }
}

function formatEmergencyAlertsInsertError(
  error: SupabaseErr,
  role: "student" | "warden"
): string {
  if (isTableMissingError(error, "emergency_alerts")) {
    return "Database tables missing. Run supabase/emergency_alerts.sql in Supabase SQL Editor.";
  }
  const msg = error.message ?? "Unknown error";
  if (error.code === "42501" || /row-level security|violates.*policy/i.test(msg)) {
    if (role === "student") {
      return "Could not save alert: this login needs a row in public.profiles with role \"student\". Register again or insert the profile in Supabase. Also confirm NEXT_PUBLIC_SUPABASE_URL is the same project where you ran the SQL.";
    }
    return "Could not save: this login needs role \"warden\" in public.profiles.";
  }
  return msg;
}

function mapComplaint(row: ComplaintRow): Complaint {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name ?? undefined,
    roomNumber: row.room_number ?? undefined,
    category: row.category as ComplaintCategory,
    title: row.title,
    description: row.description,
    status: row.status as ComplaintStatus,
    priority: row.priority as ComplaintPriority,
    isAnonymous: row.is_anonymous,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    resolvedAt: row.resolved_at ? new Date(row.resolved_at) : undefined,
    response: row.response ?? undefined,
  };
}

function mapAnnouncement(row: AnnouncementRow): Announcement {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    type: row.type as Announcement["type"],
    priority: row.priority as AnnouncementPriority,
    createdBy: row.created_by_name,
    createdAt: new Date(row.created_at),
    expiresAt: row.expires_at ? new Date(row.expires_at) : undefined,
    isPinned: row.is_pinned,
  };
}

export async function insertComplaint(input: {
  category: ComplaintCategory;
  title: string;
  description: string;
  priority: ComplaintPriority;
  isAnonymous: boolean;
  userName: string;
  roomNumber?: string;
}): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in to submit a complaint." };
  }
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const baseInsert = {
    user_id: user.id,
    user_name: input.isAnonymous ? null : input.userName,
    room_number: input.isAnonymous ? null : input.roomNumber ?? null,
    category: input.category,
    title: input.title,
    description: input.description,
    priority: input.priority,
    is_anonymous: input.isAnonymous,
    status: "pending",
  };
  let { data, error } = await supabase
    .from("complaints")
    .insert({
      ...baseInsert,
      user_id: user.id,
      block_id: profile?.blockId ?? null,
    })
    .select("id")
    .single();
  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await supabase.from("complaints").insert(baseInsert).select("id").single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    const msg = error.message ?? "Unknown error";
    return {
      ok: false,
      message:
        isTableMissingError(error, "complaints")
          ? "Database tables missing. Run supabase/complaints.sql in Supabase SQL Editor."
          : error.code === "42501" || /row-level security|violates.*policy|permission denied for relation/i.test(msg)
            ? "Could not submit complaint: this login needs a row in public.profiles (and you must be signed in). Register again or insert the profile in Supabase. Also confirm NEXT_PUBLIC_SUPABASE_URL points to the same Supabase project where you ran the SQL."
            : msg,
    };
  }
  if (!data?.id) return { ok: false, message: "Complaint submission failed. Please try again." };

  // Notify block wardens about the new complaint (fire-and-forget)
  if (profile?.blockId) {
    void notifyBlockWardens(profile.blockId, {
      type: "complaint_update",
      title: `New complaint: ${input.category}`,
      message: input.isAnonymous
        ? `Anonymous complaint — ${input.title}`
        : `${input.userName} submitted: ${input.title}`,
      link: "/warden/complaints",
    });
  }

  return { ok: true, id: data.id };
}

export async function fetchMyComplaints(): Promise<Complaint[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  if (!user) return [];
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  try {
    const baseQuery = () => supabase
      .from("complaints")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    let data;
    let error;
    if (profile?.blockId) {
      ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
      if (error && isMissingColumnError(error, "block_id")) {
        ({ data, error } = await baseQuery());
      }
    } else {
      ({ data, error } = await baseQuery());
    }

    if (error || !data) return [];
    return (data as ComplaintRow[]).map(mapComplaint);
  } catch {
    return [];
  }
}

export async function fetchComplaintById(id: string): Promise<Complaint | null> {
  const supabase = client();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.from("complaints").select("*").eq("id", id).maybeSingle();

    if (error || !data) return null;
    return mapComplaint(data as ComplaintRow);
  } catch {
    return null;
  }
}

export async function fetchAllComplaints(): Promise<Complaint[]> {
  const supabase = client();
  if (!supabase) return [];

  try {
    const user = await safeGetUser(supabase);
    const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
    const baseQuery = () => supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false });
    let data;
    let error;
    if (profile?.role === "warden" && profile.blockId) {
      ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
      if (error && isMissingColumnError(error, "block_id")) {
        ({ data, error } = await baseQuery());
      }
    } else {
      ({ data, error } = await baseQuery());
    }

    if (error || !data) return [];
    return (data as ComplaintRow[]).map(mapComplaint);
  } catch {
    return [];
  }
}

export async function updateComplaintWarden(
  id: string,
  input: { status: ComplaintStatus; response?: string }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const updates: Record<string, unknown> = {
    status: input.status,
    response: input.response ?? null,
  };
  if (input.status === "resolved") {
    updates.resolved_at = new Date().toISOString();
  }

  const { error } = await supabase.from("complaints").update(updates).eq("id", id);

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function insertAnnouncement(input: {
  title: string;
  content: string;
  priority: string;
  expiresAt: string | null;
  createdByName: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in as a warden." };
  }
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const priority = input.priority as AnnouncementPriority;
  const type: Announcement["type"] =
    priority === "urgent" ? "emergency" : priority === "important" ? "maintenance" : "general";

  let expiresAt: string | null = null;
  if (input.expiresAt) {
    expiresAt = new Date(`${input.expiresAt}T23:59:59`).toISOString();
  }

  const baseInsert = {
    created_by: user.id,
    created_by_name: input.createdByName,
    title: input.title,
    content: input.content,
    type,
    priority,
    is_pinned: priority === "urgent",
    expires_at: expiresAt,
  };
  let { error } = await supabase.from("announcements").insert({
    ...baseInsert,
    created_by: user.id,
    block_id: profile?.blockId ?? null,
  });
  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await supabase.from("announcements").insert(baseInsert);
    error = retry.error;
  }

  if (error) {
    const msg = error.message ?? "Unknown error";
    return {
      ok: false,
      message:
        isTableMissingError(error, "announcements")
          ? "Database tables missing. Run supabase/announcements.sql in Supabase SQL Editor."
          : error.code === "42501" || /row-level security|violates.*policy|permission denied for relation/i.test(msg)
            ? "Could not post announcement: this login needs role \"warden\" in public.profiles (and you must be signed in). Also confirm NEXT_PUBLIC_SUPABASE_URL points to the same Supabase project where you ran the SQL."
            : msg,
    };
  }

  return { ok: true };
}

export async function fetchAnnouncements(): Promise<Announcement[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;

  const baseQuery = () => supabase
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });
  let data;
  let error;
  if (profile?.role === "student") {
    if (profile.blockId) {
      ({ data, error } = await baseQuery().or(`block_id.eq.${profile.blockId},block_id.is.null`));
    } else {
      ({ data, error } = await baseQuery().is("block_id", null));
    }
    if (error && isMissingColumnError(error, "block_id")) {
      ({ data, error } = await baseQuery());
    }
  } else if (profile?.role === "warden" && profile.blockId) {
    ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ data, error } = await baseQuery());
    }
  } else {
    ({ data, error } = await baseQuery());
  }

  if (error || !data) return [];
  return (data as AnnouncementRow[]).map(mapAnnouncement);
}

function mapOutpass(row: OutpassRow): Outpass {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    roomNumber: row.room_number,
    destination: row.destination,
    purpose: row.purpose,
    departureDate: new Date(row.departure_date),
    departureTime: row.departure_time,
    returnDate: new Date(row.return_date),
    returnTime: row.return_time,
    emergencyContact: row.emergency_contact,
    parentPhone: row.parent_phone ?? undefined,
    status: row.status as OutpassStatus,
    createdAt: new Date(row.created_at),
    approvedBy: row.approved_by_name ?? undefined,
    approvedAt: row.approved_at ? new Date(row.approved_at) : undefined,
    remarks: row.remarks ?? undefined,
  };
}

export async function insertOutpass(input: {
  userName: string;
  roomNumber: string;
  destination: string;
  purpose: string;
  departureDate: string;
  departureTime: string;
  returnDate: string;
  returnTime: string;
  emergencyContact: string;
  parentPhone: string;
}): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in to apply for an outpass." };
  }
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const baseInsert = {
    user_id: user.id,
    user_name: input.userName,
    room_number: input.roomNumber,
    destination: input.destination,
    purpose: input.purpose,
    departure_date: input.departureDate,
    departure_time: input.departureTime,
    return_date: input.returnDate,
    return_time: input.returnTime,
    emergency_contact: input.emergencyContact,
    parent_phone: input.parentPhone,
    status: "pending",
  };

  let { error } = await supabase
    .from("outpasses")
    .insert({
      ...baseInsert,
      block_id: profile?.blockId ?? null,
    });

  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await supabase.from("outpasses").insert(baseInsert);
    error = retry.error;
  }

  if (error) {
    const msg = error.message ?? "Unknown error";
    return {
      ok: false,
      message:
        isTableMissingError(error, "outpasses")
          ? "Database tables missing. Run supabase/outpasses.sql in Supabase SQL Editor."
          : error.code === "42501" || /row-level security|violates.*policy|permission denied for relation/i.test(msg)
            ? "Could not apply for outpass: this login needs a row in public.profiles (and you must be signed in). Register again or insert the profile in Supabase. Also confirm NEXT_PUBLIC_SUPABASE_URL points to the same Supabase project where you ran the SQL."
            : msg,
    };
  }

  return { ok: true, id: `outpass-${Date.now()}` };
}

export async function fetchMyOutpasses(): Promise<Outpass[]> {
  const supabase = client();
  if (!supabase) return [];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const baseQuery = () =>
    supabase
      .from("outpasses")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

  let { data, error } =
    profile?.blockId
      ? await baseQuery().eq("block_id", profile.blockId)
      : await baseQuery();

  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await baseQuery();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) return [];
  return (data as OutpassRow[]).map(mapOutpass);
}

export async function fetchAllOutpasses(): Promise<Outpass[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () =>
    supabase
      .from("outpasses")
      .select("*")
      .order("created_at", { ascending: false });

  let { data, error } =
    profile?.role === "warden" && profile.blockId
      ? await baseQuery().eq("block_id", profile.blockId)
      : await baseQuery();

  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await baseQuery();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) return [];
  return (data as OutpassRow[]).map(mapOutpass);
}

export async function fetchOutpassById(id: string): Promise<Outpass | null> {
  const supabase = client();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("outpasses")
      .select("*")
      .eq("id", id.trim())
      .maybeSingle();
    if (error || !data) return null;
    return mapOutpass(data as OutpassRow);
  } catch {
    return null;
  }
}

export async function updateOutpassWarden(
  id: string,
  input: { status: OutpassStatus; wardenName?: string; remarks?: string }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const updates: Record<string, unknown> = { status: input.status };

  if (input.status === "approved") {
    updates.approved_by_name = input.wardenName ?? null;
    updates.approved_at = new Date().toISOString();
    updates.remarks = null;
  } else if (input.status === "rejected") {
    updates.remarks = input.remarks ?? null;
    updates.approved_by_name = null;
    updates.approved_at = null;
  }

  const { error } = await supabase.from("outpasses").update(updates).eq("id", id);

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

type HealthReportRow = {
  id: string;
  user_id: string;
  block_id: string | null;
  user_name: string;
  room_number: string;
  issue_type: string;
  symptoms: string;
  description: string;
  needs_ambulance: boolean;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type FeedbackRow = {
  id: string;
  user_id: string;
  block_id: string | null;
  user_name: string | null;
  category: string;
  rating: number;
  comment: string;
  is_anonymous: boolean;
  created_at: string;
};

function mapHealthReport(row: HealthReportRow): HealthReport {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    roomNumber: row.room_number,
    issueType: row.issue_type as HealthIssueType,
    symptoms: row.symptoms,
    description: row.description,
    needsAmbulance: row.needs_ambulance,
    status: row.status as HealthReport["status"],
    notes: row.notes ?? undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

function mapFeedback(row: FeedbackRow): Feedback {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name ?? undefined,
    category: row.category as FeedbackCategory,
    rating: row.rating,
    comment: row.comment,
    isAnonymous: row.is_anonymous,
    createdAt: new Date(row.created_at),
  };
}

export async function insertHealthReport(input: {
  userName: string;
  roomNumber: string;
  issueType: HealthIssueType;
  symptoms: string;
  description: string;
  needsAmbulance: boolean;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in to submit a health report." };
  }
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const baseInsert = {
    user_id: user.id,
    user_name: input.userName,
    room_number: input.roomNumber,
    issue_type: input.issueType,
    symptoms: input.symptoms,
    description: input.description,
    needs_ambulance: input.needsAmbulance,
    status: "reported",
  };
  let { error } = await supabase.from("health_reports").insert({
    ...baseInsert,
    user_id: user.id,
    block_id: profile?.blockId ?? null,
  });
  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await supabase.from("health_reports").insert(baseInsert);
    error = retry.error;
  }

  if (error) {
    const msg = error.message ?? "Unknown error";
    return {
      ok: false,
      message:
        isTableMissingError(error, "health_reports")
          ? "Database tables missing. Run supabase/health_reports.sql in Supabase SQL Editor."
          : error.code === "42501" || /row-level security|violates.*policy|permission denied for relation/i.test(msg)
            ? "Could not submit health report: this login needs a row in public.profiles (and you must be signed in). Register again or insert the profile in Supabase. Also confirm NEXT_PUBLIC_SUPABASE_URL points to the same Supabase project where you ran the SQL."
            : msg,
    };
  }

  // Notify block wardens about the new health report (fire-and-forget)
  if (profile?.blockId) {
    void notifyBlockWardens(profile.blockId, {
      type: "health_update",
      title: `Health report from ${input.userName}`,
      message: `${input.issueType} — ${input.symptoms.slice(0, 80)}${input.needsAmbulance ? " 🚑 Ambulance needed" : ""}`,
      link: "/warden/health",
    });
  }

  return { ok: true };
}

export async function fetchMyHealthReports(): Promise<HealthReport[]> {
  const supabase = client();
  if (!supabase) return [];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const baseQuery = () => supabase
    .from("health_reports")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  let data;
  let error;
  if (profile?.blockId) {
    ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ data, error } = await baseQuery());
    }
  } else {
    ({ data, error } = await baseQuery());
  }

  if (error || !data) return [];
  return (data as HealthReportRow[]).map(mapHealthReport);
}

export async function fetchAllHealthReports(): Promise<HealthReport[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("health_reports")
    .select("*")
    .order("created_at", { ascending: false });
  let data;
  let error;
  if (profile?.role === "warden" && profile.blockId) {
    ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ data, error } = await baseQuery());
    }
  } else {
    ({ data, error } = await baseQuery());
  }

  if (error || !data) return [];
  return (data as HealthReportRow[]).map(mapHealthReport);
}

export async function updateHealthReportWarden(
  id: string,
  input: { status: HealthReport["status"]; notes?: string }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const updates: Record<string, unknown> = { status: input.status };
  if (input.notes !== undefined) {
    updates.notes = input.notes.trim() || null;
  }

  const { error } = await supabase.from("health_reports").update(updates).eq("id", id);

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function insertFeedback(input: {
  userName: string | null;
  category: FeedbackCategory;
  rating: number;
  comment: string;
  isAnonymous: boolean;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in to submit feedback." };
  }
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const baseInsert = {
    user_id: user.id,
    user_name: input.isAnonymous ? null : input.userName,
    category: input.category,
    rating: input.rating,
    comment: input.comment.trim(),
    is_anonymous: input.isAnonymous,
  };
  let { error } = await supabase.from("feedback").insert({
    ...baseInsert,
    user_id: user.id,
    block_id: profile?.blockId ?? null,
  });
  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await supabase.from("feedback").insert(baseInsert);
    error = retry.error;
  }

  if (error) {
    const msg = error.message ?? "Unknown error";
    return {
      ok: false,
      message:
        isTableMissingError(error, "feedback")
          ? "Database tables missing. Run supabase/feedback.sql in Supabase SQL Editor."
          : error.code === "42501" || /row-level security|violates.*policy|permission denied for relation/i.test(msg)
            ? "Could not submit feedback: this login needs a row in public.profiles (and you must be signed in). Register again or insert the profile in Supabase. Also confirm NEXT_PUBLIC_SUPABASE_URL points to the same Supabase project where you ran the SQL."
            : msg,
    };
  }

  return { ok: true };
}

export async function fetchMyFeedback(): Promise<Feedback[]> {
  const supabase = client();
  if (!supabase) return [];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("feedback")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return (data as FeedbackRow[]).map(mapFeedback);
}

export async function fetchAllFeedback(): Promise<Feedback[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("feedback")
    .select("*")
    .order("created_at", { ascending: false });
  let data;
  let error;
  if (profile?.role === "warden" && profile.blockId) {
    ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ data, error } = await baseQuery());
    }
  } else {
    ({ data, error } = await baseQuery());
  }

  if (error || !data) return [];
  return (data as FeedbackRow[]).map(mapFeedback);
}

type VisitorRow = {
  id: string;
  block_id: string | null;
  visitor_name: string;
  phone: string;
  purpose: string;
  student_name: string;
  room_number: string;
  relationship: string;
  status: string;
  check_in_at: string;
  check_out_at: string | null;
  logged_by: string;
  logged_by_name: string;
};

function mapVisitor(row: VisitorRow): Visitor {
  return {
    id: row.id,
    name: row.visitor_name,
    phone: row.phone,
    purpose: row.purpose,
    studentName: row.student_name,
    roomNumber: row.room_number,
    relationship: row.relationship,
    status: row.status as VisitorStatus,
    checkInTime: new Date(row.check_in_at),
    checkOutTime: row.check_out_at ? new Date(row.check_out_at) : undefined,
    loggedByName: row.logged_by_name,
  };
}

export async function fetchAllVisitors(): Promise<Visitor[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("visitors")
    .select("*")
    .order("check_in_at", { ascending: false });
  let data;
  let error;
  if (profile?.role === "warden" && profile.blockId) {
    ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ data, error } = await baseQuery());
    }
  } else {
    ({ data, error } = await baseQuery());
  }

  if (error || !data) return [];
  return (data as VisitorRow[]).map(mapVisitor);
}

export async function fetchCheckedInVisitorCount(): Promise<number> {
  const supabase = client();
  if (!supabase) return 0;

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("visitors")
    .select("*", { count: "exact", head: true })
    .eq("status", "checked-in");
  let count;
  let error;
  if (profile?.role === "warden" && profile.blockId) {
    ({ count, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ count, error } = await baseQuery());
    }
  } else {
    ({ count, error } = await baseQuery());
  }

  if (error || count == null) return 0;
  return count;
}

export async function insertVisitor(input: {
  visitorName: string;
  phone: string;
  purpose: string;
  studentName: string;
  roomNumber: string;
  relationship: string;
  loggedByName: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in as a warden to log visitors." };
  }
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const baseInsert = {
    visitor_name: input.visitorName.trim(),
    phone: input.phone.trim(),
    purpose: input.purpose.trim(),
    student_name: input.studentName.trim(),
    room_number: input.roomNumber.trim(),
    relationship: input.relationship.trim(),
    status: "checked-in",
    logged_by: user.id,
    logged_by_name: input.loggedByName,
  };
  let { error } = await supabase.from("visitors").insert({
    ...baseInsert,
    block_id: profile?.blockId ?? null,
  });
  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await supabase.from("visitors").insert(baseInsert);
    error = retry.error;
  }

  if (error) {
    const msg = error.message ?? "Unknown error";
    return {
      ok: false,
      message:
        isTableMissingError(error, "visitors")
          ? "Database tables missing. Run supabase/visitors.sql in Supabase SQL Editor."
          : error.code === "42501" || /row-level security|violates.*policy|permission denied for relation/i.test(msg)
            ? "Could not log visitor: this login needs role \"warden\" in public.profiles (and you must be signed in). Also confirm NEXT_PUBLIC_SUPABASE_URL points to the same Supabase project where you ran the SQL."
            : msg,
    };
  }

  return { ok: true };
}

export async function checkOutVisitor(
  id: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const { error } = await supabase
    .from("visitors")
    .update({
      status: "checked-out",
      check_out_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "checked-in");

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

type EmergencyAlertRow = {
  id: string;
  source: string;
  block_id: string | null;
  user_id: string | null;
  user_name: string | null;
  room_number: string | null;
  alert_type: string;
  message: string | null;
  location: string | null;
  status: string;
  responded_at: string | null;
  responded_by_name: string | null;
  created_by: string;
  created_by_name: string;
  created_at: string;
};

function mapEmergencyAlert(row: EmergencyAlertRow): EmergencyAlert {
  return {
    id: row.id,
    source: row.source as EmergencyAlertSource,
    userId: row.user_id ?? undefined,
    userName: row.user_name ?? undefined,
    roomNumber: row.room_number ?? undefined,
    type: row.alert_type as EmergencyAlertType,
    message: row.message ?? undefined,
    location: row.location ?? undefined,
    createdAt: new Date(row.created_at),
    createdByName: row.created_by_name,
    status: row.status as EmergencyAlertStatus,
    respondedAt: row.responded_at ? new Date(row.responded_at) : undefined,
    respondedBy: row.responded_by_name ?? undefined,
  };
}

export async function insertStudentEmergencyAlert(input: {
  type: EmergencyType;
  message?: string;
  location?: string;
  userName: string;
  roomNumber: string | null;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in to send an emergency alert." };
  }
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const defaultMsg =
    input.type === "sos"
      ? "SOS — immediate help requested"
      : `${input.type.charAt(0).toUpperCase() + input.type.slice(1)} emergency reported via app`;

  const baseInsert = {
    source: "student",
    user_id: user.id,
    user_name: input.userName,
    room_number: input.roomNumber,
    alert_type: input.type,
    message: (input.message?.trim() || defaultMsg).slice(0, 2000),
    location: input.location?.trim() || null,
    status: "active",
    created_by: user.id,
    created_by_name: input.userName,
  };
  let { error } = await supabase.from("emergency_alerts").insert({
    ...baseInsert,
    source: "student",
    block_id: profile?.blockId ?? null,
  });
  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await supabase.from("emergency_alerts").insert(baseInsert);
    error = retry.error;
  }

  if (error) {
    return {
      ok: false,
      message: formatEmergencyAlertsInsertError(error, "student"),
    };
  }

  // Notify all wardens in the same block about the SOS (fire-and-forget)
  if (profile?.blockId) {
    void notifyBlockWardens(profile.blockId, {
      type: "sos_alert",
      title: `🚨 SOS Alert from ${input.userName}`,
      message: `Room ${input.roomNumber ?? "unknown"} — ${input.type.toUpperCase()} emergency`,
      link: "/warden/alerts",
    });
  }

  return { ok: true };
}

export async function insertWardenEmergencyBroadcast(input: {
  alertType: Exclude<EmergencyAlertType, "sos">;
  message: string;
  createdByName: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in as a warden." };
  }
  const profile = await fetchCurrentProfileContext(supabase, user.id);

  const baseInsert = {
    source: "warden",
    user_id: null,
    user_name: null,
    room_number: null,
    alert_type: input.alertType,
    message: input.message.trim().slice(0, 2000),
    location: null,
    status: "sent",
    created_by: user.id,
    created_by_name: input.createdByName,
  };
  let { error } = await supabase.from("emergency_alerts").insert({
    ...baseInsert,
    source: "warden",
    block_id: profile?.blockId ?? null,
  });
  if (error && isMissingColumnError(error, "block_id")) {
    const retry = await supabase.from("emergency_alerts").insert(baseInsert);
    error = retry.error;
  }

  if (error) {
    return {
      ok: false,
      message: formatEmergencyAlertsInsertError(error, "warden"),
    };
  }

  // Notify all students in the same block about the emergency broadcast (fire-and-forget)
  if (profile?.blockId) {
    void notifyBlockStudents(profile.blockId, {
      type: "emergency_broadcast",
      title: `⚠️ Emergency Alert: ${input.alertType}`,
      message: input.message.slice(0, 120),
      link: "/announcements",
    });
  }

  return { ok: true };
}

export async function fetchAllEmergencyAlerts(): Promise<EmergencyAlert[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("emergency_alerts")
    .select("*")
    .order("created_at", { ascending: false });
  let data;
  let error;
  if (profile?.blockId) {
    ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ data, error } = await baseQuery());
    }
  } else {
    ({ data, error } = await baseQuery());
  }

  if (error || !data) return [];
  return (data as EmergencyAlertRow[]).map(mapEmergencyAlert);
}

export async function fetchOpenStudentEmergencyAlerts(): Promise<EmergencyAlert[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("emergency_alerts")
    .select("*")
    .eq("source", "student")
    .in("status", ["active", "responding"])
    .order("created_at", { ascending: false });
  let data;
  let error;
  if (profile?.blockId) {
    ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ data, error } = await baseQuery());
    }
  } else {
    ({ data, error } = await baseQuery());
  }

  if (error || !data) return [];
  return (data as EmergencyAlertRow[]).map(mapEmergencyAlert);
}

export async function fetchActiveStudentEmergencyCount(): Promise<number> {
  const supabase = client();
  if (!supabase) return 0;

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("emergency_alerts")
    .select("*", { count: "exact", head: true })
    .eq("source", "student")
    .in("status", ["active", "responding"]);
  let count;
  let error;
  if (profile?.blockId) {
    ({ count, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ count, error } = await baseQuery());
    }
  } else {
    ({ count, error } = await baseQuery());
  }

  if (error || count == null) return 0;
  return count;
}

export async function updateStudentEmergencyAlert(
  id: string,
  input: { status: "responding" | "resolved"; wardenName: string }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const updates: Record<string, unknown> = {
    status: input.status,
    responded_by_name: input.wardenName,
  };
  if (input.status === "resolved") {
    updates.responded_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from("emergency_alerts")
    .update(updates)
    .eq("id", id)
    .eq("source", "student");

  if (error) {
    return { ok: false, message: error.message };
  }
  return { ok: true };
}

export async function fetchRecentWardenBroadcasts(limit = 10): Promise<EmergencyAlert[]> {
  const supabase = client();
  if (!supabase) return [];

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("emergency_alerts")
    .select("*")
    .eq("source", "warden")
    .order("created_at", { ascending: false })
    .limit(limit);
  let data;
  let error;
  if (profile?.role === "student") {
    if (profile.blockId) {
      ({ data, error } = await baseQuery().or(`block_id.eq.${profile.blockId},block_id.is.null`));
    } else {
      ({ data, error } = await baseQuery().is("block_id", null));
    }
  } else if (profile?.role === "warden" && profile.blockId) {
    ({ data, error } = await baseQuery().eq("block_id", profile.blockId));
  } else {
    ({ data, error } = await baseQuery());
  }
  if (error && isMissingColumnError(error, "block_id")) {
    ({ data, error } = await baseQuery());
  }

  if (error || !data) return [];
  return (data as EmergencyAlertRow[]).map(mapEmergencyAlert);
}

export async function fetchMyBroadcastAcknowledgementAlertIds(): Promise<Set<string>> {
  const supabase = client();
  if (!supabase) return new Set();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Set();

  const { data, error } = await supabase
    .from("emergency_broadcast_acknowledgements")
    .select("alert_id")
    .eq("user_id", user.id);

  if (error || !data) return new Set();
  return new Set((data as { alert_id: string }[]).map((r) => r.alert_id));
}

export async function acknowledgeEmergencyBroadcast(
  alertId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return { ok: false, message: "You must be signed in to acknowledge." };
  }

  const { error } = await supabase.from("emergency_broadcast_acknowledgements").insert({
    alert_id: alertId,
    user_id: user.id,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: true };
    }
    const msg = error.message ?? "Unknown error";
    return {
      ok: false,
      message:
        isTableMissingError(error, "emergency_broadcast_acknowledgements")
          ? "Database tables missing. Run supabase/emergency_broadcast_acknowledgements.sql in Supabase SQL Editor."
          : error.code === "42501" || /row-level security|violates.*policy|permission denied for relation/i.test(msg)
            ? "Could not acknowledge: this login needs a row in public.profiles (and you must be signed in). Register again or insert the profile in Supabase. Also confirm NEXT_PUBLIC_SUPABASE_URL points to the same Supabase project where you ran the SQL."
            : msg,
    };
  }

  return { ok: true };
}

export async function fetchAcknowledgementCountsForBroadcasts(
  alertIds: string[]
): Promise<Record<string, number>> {
  const supabase = client();
  if (!supabase || alertIds.length === 0) return {};

  const { data, error } = await supabase
    .from("emergency_broadcast_acknowledgements")
    .select("alert_id")
    .in("alert_id", alertIds);

  if (error || !data) return {};

  const counts: Record<string, number> = {};
  for (const row of data as { alert_id: string }[]) {
    counts[row.alert_id] = (counts[row.alert_id] ?? 0) + 1;
  }
  return counts;
}

/** Wardens only (requires profiles_warden_read_all.sql); students see at most themselves → low count. */
export async function fetchStudentProfileCount(): Promise<number> {
  const supabase = client();
  if (!supabase) return 0;

  const user = await safeGetUser(supabase);
  const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
  const baseQuery = () => supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "student");
  let count;
  let error;
  if (profile?.role === "warden" && profile.blockId) {
    ({ count, error } = await baseQuery().eq("block_id", profile.blockId));
    if (error && isMissingColumnError(error, "block_id")) {
      ({ count, error } = await baseQuery());
    }
  } else {
    ({ count, error } = await baseQuery());
  }

  if (error || count == null) return 0;
  return count;
}

// ─────────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────────
import type {
  Notification,
  NotificationType,
  Block,
  Room,
  RoomAssignment,
  AuditLog,
  SLAConfig,
  Profile,
  UserRole,
} from "@/lib/types";

type NotificationRow = {
  id: string;
  user_id: string;
  title: string;
  message: string | null;
  type: string;
  read: boolean;
  link: string | null;
  created_at: string;
};

function mapNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    message: row.message ?? undefined,
    type: row.type as NotificationType,
    read: row.read,
    link: row.link ?? undefined,
    createdAt: new Date(row.created_at),
  };
}

export async function fetchMyNotifications(limit = 10): Promise<Notification[]> {
  const supabase = client();
  if (!supabase) return [];
  const user = await safeGetUser(supabase);
  if (!user) return [];
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return (data as NotificationRow[]).map(mapNotification);
}

export async function fetchMyUnreadNotificationCount(): Promise<number> {
  const supabase = client();
  if (!supabase) return 0;
  const user = await safeGetUser(supabase);
  if (!user) return 0;
  const { count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("read", false);
  if (error || count == null) return 0;
  return count;
}

export async function markNotificationRead(
  id: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const user = await safeGetUser(supabase);
  if (!user) return { ok: false, message: "Not signed in." };
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", user.id)
    .eq("read", false);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function insertNotification(input: {
  userId: string;
  title: string;
  message?: string;
  type: NotificationType;
  link?: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { error } = await supabase.from("notifications").insert({
    user_id: input.userId,
    title: input.title,
    message: input.message ?? null,
    type: input.type,
    link: input.link ?? null,
    read: false,
  });
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// BLOCKS
// ─────────────────────────────────────────────────────────────
type BlockRow = {
  id: string;
  name: string;
  capacity: number | null;
  floors: number | null;
  gender: string | null;
  warden_id: string | null;
  created_at: string;
  profiles?: { full_name: string } | null;
};

function mapBlock(row: BlockRow): Block {
  return {
    id: row.id,
    name: row.name,
    capacity: row.capacity ?? undefined,
    floors: row.floors ?? undefined,
    gender: row.gender ?? "female",
    wardenId: row.warden_id ?? undefined,
    wardenName: row.profiles?.full_name ?? undefined,
    createdAt: new Date(row.created_at),
  };
}

export async function fetchAllBlocks(): Promise<Block[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("blocks")
      .select("*, profiles(full_name)")
      .order("name");
    if (error || !data) return [];
    return (data as BlockRow[]).map(mapBlock);
  } catch {
    return [];
  }
}

export async function insertBlock(input: {
  name: string;
  capacity?: number;
  floors?: number;
  gender?: string;
  wardenId?: string;
}): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { data, error } = await supabase
    .from("blocks")
    .insert({
      name: input.name.trim(),
      capacity: input.capacity ?? null,
      floors: input.floors ?? null,
      gender: input.gender ?? "female",
      warden_id: input.wardenId ?? null,
    })
    .select("id")
    .single();
  if (error) return { ok: false, message: error.message };
  return { ok: true, id: (data as { id: string }).id };
}

export async function updateBlock(
  id: string,
  input: { name?: string; capacity?: number; floors?: number; gender?: string; wardenId?: string | null }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name.trim();
  if (input.capacity !== undefined) updates.capacity = input.capacity;
  if (input.floors !== undefined) updates.floors = input.floors;
  if (input.gender !== undefined) updates.gender = input.gender;
  if (input.wardenId !== undefined) updates.warden_id = input.wardenId;
  const { error } = await supabase.from("blocks").update(updates).eq("id", id);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function deleteBlock(id: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { error } = await supabase.from("blocks").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// ROOMS
// ─────────────────────────────────────────────────────────────
type RoomRow = {
  id: string;
  block_id: string;
  room_number: string;
  floor: number | null;
  capacity: number;
  current_occupancy: number;
  created_at: string;
  blocks?: { name: string } | null;
};

function mapRoom(row: RoomRow): Room {
  return {
    id: row.id,
    blockId: row.block_id,
    blockName: row.blocks?.name ?? undefined,
    roomNumber: row.room_number,
    floor: row.floor ?? undefined,
    capacity: row.capacity,
    currentOccupancy: row.current_occupancy,
    createdAt: new Date(row.created_at),
  };
}

export async function fetchAllRooms(): Promise<Room[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const user = await safeGetUser(supabase);
    const profile = user ? await fetchCurrentProfileContext(supabase, user.id) : null;
    let query = supabase
      .from("rooms")
      .select("*, blocks(name)")
      .order("room_number");
    if (profile?.role === "warden" && profile.blockId) {
      query = query.eq("block_id", profile.blockId);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return (data as RoomRow[]).map(mapRoom);
  } catch {
    return [];
  }
}

export async function fetchRoomsByBlock(blockId: string): Promise<Room[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("rooms")
      .select("*, blocks(name)")
      .eq("block_id", blockId)
      .order("room_number");
    if (error || !data) return [];
    return (data as RoomRow[]).map(mapRoom);
  } catch {
    return [];
  }
}

export async function insertRoom(input: {
  blockId: string;
  roomNumber: string;
  floor?: number;
  capacity?: number;
}): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { data, error } = await supabase
    .from("rooms")
    .insert({
      block_id: input.blockId,
      room_number: input.roomNumber.trim(),
      floor: input.floor ?? null,
      capacity: input.capacity ?? 2,
      current_occupancy: 0,
    })
    .select("id")
    .single();
  if (error) return { ok: false, message: error.message };
  return { ok: true, id: (data as { id: string }).id };
}

export async function updateRoom(
  id: string,
  input: { roomNumber?: string; floor?: number; capacity?: number; currentOccupancy?: number }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const updates: Record<string, unknown> = {};
  if (input.roomNumber !== undefined) updates.room_number = input.roomNumber.trim();
  if (input.floor !== undefined) updates.floor = input.floor;
  if (input.capacity !== undefined) updates.capacity = input.capacity;
  if (input.currentOccupancy !== undefined) updates.current_occupancy = input.currentOccupancy;
  const { error } = await supabase.from("rooms").update(updates).eq("id", id);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function deleteRoom(id: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { error } = await supabase.from("rooms").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// ROOM ASSIGNMENTS
// ─────────────────────────────────────────────────────────────
type RoomAssignmentRow = {
  id: string;
  room_id: string;
  student_id: string;
  bed_number: number | null;
  assigned_at: string;
  vacated_at: string | null;
  rooms?: { room_number: string; floor: number | null; blocks?: { name: string } | null } | null;
  profiles?: { full_name: string } | null;
};

function mapRoomAssignment(row: RoomAssignmentRow): RoomAssignment {
  return {
    id: row.id,
    roomId: row.room_id,
    roomNumber: row.rooms?.room_number ?? undefined,
    blockName: row.rooms?.blocks?.name ?? undefined,
    floor: row.rooms?.floor ?? undefined,
    studentId: row.student_id,
    studentName: row.profiles?.full_name ?? undefined,
    bedNumber: row.bed_number ?? undefined,
    assignedAt: new Date(row.assigned_at),
    vacatedAt: row.vacated_at ? new Date(row.vacated_at) : undefined,
  };
}

export async function fetchMyRoomAssignment(): Promise<RoomAssignment | null> {
  const supabase = client();
  if (!supabase) return null;
  const user = await safeGetUser(supabase);
  if (!user) return null;
  try {
    const { data, error } = await supabase
      .from("room_assignments")
      .select("*, rooms(room_number, floor, blocks(name)), profiles(full_name)")
      .eq("student_id", user.id)
      .is("vacated_at", null)
      .maybeSingle();
    if (error || !data) return null;
    return mapRoomAssignment(data as RoomAssignmentRow);
  } catch {
    return null;
  }
}

export async function fetchMyRoommates(): Promise<RoomAssignment[]> {
  const supabase = client();
  if (!supabase) return [];
  const user = await safeGetUser(supabase);
  if (!user) return [];
  try {
    const myAssignment = await fetchMyRoomAssignment();
    if (!myAssignment?.roomId) return [];
    const { data, error } = await supabase
      .from("room_assignments")
      .select("*, rooms(room_number, floor, blocks(name)), profiles(full_name)")
      .eq("room_id", myAssignment.roomId)
      .neq("student_id", user.id)
      .is("vacated_at", null)
      .order("bed_number", { ascending: true });
    if (error || !data) return [];
    return (data as RoomAssignmentRow[]).map(mapRoomAssignment);
  } catch {
    return [];
  }
}

export async function fetchRoomAssignmentsByRoom(roomId: string): Promise<RoomAssignment[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("room_assignments")
      .select("*, rooms(room_number, floor, blocks(name)), profiles(full_name)")
      .eq("room_id", roomId)
      .is("vacated_at", null);
    if (error || !data) return [];
    return (data as RoomAssignmentRow[]).map(mapRoomAssignment);
  } catch {
    return [];
  }
}

export async function assignStudentToRoom(input: {
  roomId: string;
  studentId: string;
  bedNumber?: number;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { error } = await supabase.from("room_assignments").insert({
    room_id: input.roomId,
    student_id: input.studentId,
    bed_number: input.bedNumber ?? null,
  });
  if (error) return { ok: false, message: error.message };

  // Best-effort: keep student profile assignment in sync (room_id + block_id + room_number).
  try {
    const { data: roomInfo } = await supabase
      .from("rooms")
      .select("room_number, block_id")
      .eq("id", input.roomId)
      .maybeSingle();
    if (roomInfo) {
      await supabase
        .from("profiles")
        .update({
          room_id: input.roomId,
          room_number: (roomInfo as { room_number?: string | null }).room_number ?? null,
          block_id: (roomInfo as { block_id?: string | null }).block_id ?? null,
        })
        .eq("id", input.studentId);
    }
  } catch {
    // ignore
  }

  // Best-effort: update current_occupancy via manual update
  try {
    const { data: room } = await supabase
      .from("rooms")
      .select("current_occupancy")
      .eq("id", input.roomId)
      .single();
    if (room) {
      await supabase
        .from("rooms")
        .update({ current_occupancy: (room.current_occupancy ?? 0) + 1 })
        .eq("id", input.roomId);
    }
  } catch {
    // Non-critical — ignore
  }
  return { ok: true };
}

export async function vacateStudentFromRoom(
  assignmentId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { error } = await supabase
    .from("room_assignments")
    .update({ vacated_at: new Date().toISOString() })
    .eq("id", assignmentId);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// AUDIT LOGS
// ─────────────────────────────────────────────────────────────
type AuditLogRow = {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  table_name: string | null;
  record_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  created_at: string;
};

function mapAuditLog(row: AuditLogRow): AuditLog {
  return {
    id: row.id,
    actorId: row.actor_id ?? undefined,
    actorName: row.actor_name ?? undefined,
    action: row.action,
    tableName: row.table_name ?? undefined,
    recordId: row.record_id ?? undefined,
    oldValues: row.old_values ?? undefined,
    newValues: row.new_values ?? undefined,
    createdAt: new Date(row.created_at),
  };
}

export async function fetchAuditLogs(limit = 100): Promise<AuditLog[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return (data as AuditLogRow[]).map(mapAuditLog);
  } catch {
    return [];
  }
}

export async function insertAuditLog(input: {
  actorId?: string;
  actorName?: string;
  action: string;
  tableName?: string;
  recordId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { error } = await supabase.from("audit_logs").insert({
    actor_id: input.actorId ?? null,
    actor_name: input.actorName ?? null,
    action: input.action,
    table_name: input.tableName ?? null,
    record_id: input.recordId ?? null,
    old_values: input.oldValues ?? null,
    new_values: input.newValues ?? null,
  });
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// SLA CONFIG
// ─────────────────────────────────────────────────────────────
type SLAConfigRow = {
  id: string;
  category: string;
  hours: number;
  updated_by: string | null;
  updated_at: string;
};

function mapSLAConfig(row: SLAConfigRow): SLAConfig {
  return {
    id: row.id,
    category: row.category,
    hours: row.hours,
    updatedBy: row.updated_by ?? undefined,
    updatedAt: new Date(row.updated_at),
  };
}

export async function fetchSLAConfig(): Promise<SLAConfig[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("sla_config")
      .select("*")
      .order("category");
    if (error || !data) return [];
    return (data as SLAConfigRow[]).map(mapSLAConfig);
  } catch {
    return [];
  }
}

export async function upsertSLAConfig(
  category: string,
  hours: number
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const user = await safeGetUser(supabase);
  const { error } = await supabase.from("sla_config").upsert(
    {
      category,
      hours,
      updated_by: user?.id ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "category" }
  );
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// ADMIN — PROFILE MANAGEMENT
// ─────────────────────────────────────────────────────────────
type ProfileAdminRow = {
  id: string;
  role: string;
  full_name: string;
  email: string;
  status: string | null;
  room_id: string | null;
  room_number: string | null;
  registration_number: string | null;
  phone: string | null;
  block_id: string | null;
  is_active: boolean;
  created_at: string;
};

function mapProfile(row: ProfileAdminRow): Profile {
  return {
    id: row.id,
    role: row.role as UserRole,
    fullName: row.full_name,
    email: row.email,
    status: row.status ?? undefined,
    roomId: row.room_id ?? undefined,
    roomNumber: row.room_number ?? undefined,
    registrationNumber: row.registration_number ?? undefined,
    phone: row.phone ?? undefined,
    blockId: row.block_id ?? undefined,
    isActive: row.is_active,
    createdAt: new Date(row.created_at),
  };
}

export async function fetchAllProfiles(): Promise<Profile[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return (data as ProfileAdminRow[]).map(mapProfile);
  } catch {
    return [];
  }
}

export async function fetchProfileById(id: string): Promise<Profile | null> {
  const supabase = client();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return null;
    return mapProfile(data as ProfileAdminRow);
  } catch {
    return null;
  }
}

export async function updateProfileStatus(
  id: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function updateProfileAdmin(
  id: string,
  input: {
    fullName?: string;
    roomNumber?: string | null;
    roomId?: string | null;
    blockId?: string | null;
    status?: string | null;
    role?: UserRole;
  }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const supabase = client();
  if (!supabase) return { ok: false, message: "Supabase not configured." };
  const updates: Record<string, unknown> = {};
  if (input.fullName !== undefined) updates.full_name = input.fullName.trim();
  if (input.roomNumber !== undefined) updates.room_number = input.roomNumber;
  if (input.roomId !== undefined) updates.room_id = input.roomId;
  if (input.blockId !== undefined) updates.block_id = input.blockId;
  if (input.status !== undefined) updates.status = input.status;
  if (input.role !== undefined) updates.role = input.role;
  const { error } = await supabase.from("profiles").update(updates).eq("id", id);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function fetchWardenProfiles(): Promise<Profile[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("role", "warden")
      .order("full_name");
    if (error || !data) return [];
    return (data as ProfileAdminRow[]).map(mapProfile);
  } catch {
    return [];
  }
}

export async function fetchStudentProfiles(): Promise<Profile[]> {
  const supabase = client();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("role", "student")
      .order("full_name");
    if (error || !data) return [];
    return (data as ProfileAdminRow[]).map(mapProfile);
  } catch {
    return [];
  }
}

export async function fetchAdminDashboardStats(): Promise<{
  totalStudents: number;
  totalWardens: number;
  totalBlocks: number;
  openComplaints: number;
  activeSOS: number;
}> {
  const supabase = client();
  if (!supabase) return { totalStudents: 0, totalWardens: 0, totalBlocks: 0, openComplaints: 0, activeSOS: 0 };
  try {
    const [students, wardens, blocks, complaints, sos] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
      supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "warden"),
      supabase.from("blocks").select("*", { count: "exact", head: true }),
      supabase.from("complaints").select("*", { count: "exact", head: true }).in("status", ["pending", "in-progress"]),
      supabase.from("emergency_alerts").select("*", { count: "exact", head: true }).eq("source", "student").in("status", ["active", "responding"]),
    ]);
    return {
      totalStudents: students.count ?? 0,
      totalWardens: wardens.count ?? 0,
      totalBlocks: blocks.count ?? 0,
      openComplaints: complaints.count ?? 0,
      activeSOS: sos.count ?? 0,
    };
  } catch {
    return { totalStudents: 0, totalWardens: 0, totalBlocks: 0, openComplaints: 0, activeSOS: 0 };
  }
}
