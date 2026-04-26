"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase-client";
import type { User } from "@supabase/supabase-js";

export type AuthRole = "student" | "warden" | "admin";

export type AuthSessionUser = {
  role: AuthRole;
  fullName: string;
  email: string;
  blockId?: string;
  status?: string;
  roomId?: string;
  roomNumber?: string;
  registrationNumber?: string;
  phone?: string;
};

type ProfileInsert = {
  id: string;
  role: AuthRole;
  full_name: string;
  email: string;
  room_number?: string | null;
  room_id?: string | null;
  registration_number?: string | null;
  phone?: string | null;
  block_id?: string | null;
  status?: string | null;
};

function getClientOrError() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return {
      ok: false as const,
      message: "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }
  return { ok: true as const, supabase };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const anyErr = err as { name?: unknown; message?: unknown };
  return anyErr.name === "AbortError" || (typeof anyErr.message === "string" && anyErr.message.includes("AbortError"));
}

let currentSessionUserPromise: Promise<AuthSessionUser | null> | null = null;

type ProfileRow = {
  block_id: string | null;
  status: string | null;
  room_id: string | null;
  room_number: string | null;
  registration_number: string | null;
  phone: string | null;
};

type RoomLookupRow = {
  id: string;
  block_id: string | null;
};

export async function signUpWithRole(input: {
  role: AuthRole;
  fullName: string;
  email: string;
  password: string;
  roomNumber?: string;
  registrationNumber?: string;
  phone?: string;
}) {
  const client = getClientOrError();
  if (!client.ok) return client;
  try {
    const normalizedEmail = input.email.trim().toLowerCase();
    const status = input.role === "warden" ? "pending_approval" : "active";
    const { data, error } = await client.supabase.auth.signUp({
      email: normalizedEmail,
      password: input.password,
      options: {
        data: {
          role: input.role,
          status,
          full_name: input.fullName.trim(),
          room_number: input.roomNumber?.trim() || null,
          registration_number: input.registrationNumber?.trim() || null,
          phone: input.phone?.trim() || null,
        },
      },
    });

    if (error) {
      return { ok: false as const, message: error.message };
    }

    if (data.user?.id) {
      const profile: ProfileInsert = {
        id: data.user.id,
        role: input.role,
        status,
        full_name: input.fullName.trim(),
        email: normalizedEmail,
        room_number: input.roomNumber?.trim() || null,
        room_id: null,
        registration_number: input.registrationNumber?.trim() || null,
        phone: input.phone?.trim() || null,
        block_id: null,
      };

      const { error: profileError } = await client.supabase
        .from("profiles")
        .upsert(profile, { onConflict: "id" });

      if (profileError) {
        return {
          ok: true as const,
          message:
            "Account created. Profile details were not saved yet. Run supabase/profiles.sql in Supabase SQL Editor.",
        };
      }
    }

    return { ok: true as const };
  } catch {
    return {
      ok: false as const,
      message:
        "Unable to connect to Supabase. Check NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and internet connectivity.",
    };
  }
}

export async function signInWithRole(input: { role: AuthRole; email: string; password: string }) {
  const client = getClientOrError();
  if (!client.ok) return client;
  try {
    const { data, error } = await client.supabase.auth.signInWithPassword({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });

    if (error) {
      return { ok: false as const, message: error.message };
    }

    // 1. Check user_metadata.role first (fastest)
    const metaRole = data.user.user_metadata.role as AuthRole | undefined;

    if (metaRole && metaRole === input.role) {
      return { ok: true as const };
    }

    // 2. Fallback: query profiles table (handles admin accounts created via Supabase Dashboard
    //    where user_metadata was not set, or legacy accounts)
    const { data: profile } = await client.supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", data.user.id)
      .single();

    if (profile) {
      const profileRole = profile.role as AuthRole | undefined;

      // Check account is active
      if (profile.is_active === false) {
        await client.supabase.auth.signOut();
        return { ok: false as const, message: "Your account has been deactivated. Contact the administrator." };
      }

      if (profileRole === input.role) {
        return { ok: true as const };
      }

      // Role mismatch — sign out and tell them
      await client.supabase.auth.signOut();
      return {
        ok: false as const,
        message: `This account is registered as a ${profileRole ?? "unknown"} — please use the ${profileRole ?? "correct"} login tab.`,
      };
    }

    // 3. No profile row and meta mismatch — check if meta role at least exists
    if (metaRole && metaRole !== input.role) {
      await client.supabase.auth.signOut();
      return {
        ok: false as const,
        message: `This account is not a ${input.role} account. Please use the ${metaRole} login tab.`,
      };
    }

    // 4. No role info at all (account has no profile yet)
    await client.supabase.auth.signOut();
    return {
      ok: false as const,
      message: "Account role could not be verified. Please contact the administrator.",
    };
  } catch {
    return {
      ok: false as const,
      message:
        "Unable to connect to Supabase. Check NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and internet connectivity.",
    };
  }
}


export async function getCurrentSessionUser(): Promise<AuthSessionUser | null> {
  if (currentSessionUserPromise) return currentSessionUserPromise;

  currentSessionUserPromise = (async () => {
    const client = getClientOrError();
    if (!client.ok) return null;

    // Supabase uses a cross-tab lock; concurrent calls can throw AbortError.
    // De-dupe calls and retry once to avoid crashing the UI.
    let user: User | null = null;
    try {
      const { data, error } = await client.supabase.auth.getUser();
      if (error || !data.user) return null;
      user = data.user;
    } catch (err) {
      if (!isAbortError(err)) return null;
      await sleep(50);
      try {
        const { data, error } = await client.supabase.auth.getUser();
        if (error || !data.user) return null;
        user = data.user;
      } catch {
        return null;
      }
    }

    if (!user) return null;

    const metadata = user.user_metadata ?? {};
    const role = metadata.role as AuthRole | undefined;
    const fullName = (metadata.full_name as string | undefined) ?? user.email ?? "User";
    const email = user.email ?? "";

    if (!role || !email) {
      return null;
    }

    let blockId = metadata.block_id as string | undefined;
    let status = metadata.status as string | undefined;
    let roomId = metadata.room_id as string | undefined;
    let roomNumber = metadata.room_number as string | undefined;
    let registrationNumber = metadata.registration_number as string | undefined;
    let phone = metadata.phone as string | undefined;

    let profile: ProfileRow | null = null;
    try {
      const { data: profileData } = await client.supabase
        .from("profiles")
        .select("block_id, status, room_id, room_number, registration_number, phone")
        .eq("id", user.id)
        .maybeSingle();
      profile = (profileData ?? null) as ProfileRow | null;
    } catch {
      profile = null;
    }

    if (profile) {
      blockId = (profile.block_id as string | null) ?? blockId;
      status = (profile.status as string | null) ?? status;
      roomId = (profile.room_id as string | null) ?? roomId;
      roomNumber = (profile.room_number as string | null) ?? roomNumber;
      registrationNumber = (profile.registration_number as string | null) ?? registrationNumber;
      phone = (profile.phone as string | null) ?? phone;
    }

    // Backward compatibility: when profile has room_number but no room_id/block_id,
    // resolve them from rooms table so UI can still show consistent assignment details.
    if (roomNumber && (!roomId || !blockId)) {
      try {
        const { data: roomData } = await client.supabase
          .from("rooms")
          .select("id, block_id")
          .eq("room_number", roomNumber)
          .limit(1)
          .maybeSingle();
        const room = (roomData ?? null) as RoomLookupRow | null;
        if (room) {
          roomId = roomId ?? room.id;
          blockId = blockId ?? room.block_id ?? undefined;
        }
      } catch {
        // Best-effort lookup; ignore failures to avoid blocking session load.
      }
    }

    return {
      role,
      fullName,
      email,
      blockId,
      status,
      roomId,
      roomNumber,
      registrationNumber,
      phone,
    };
  })();

  try {
    return await currentSessionUserPromise;
  } finally {
    currentSessionUserPromise = null;
  }
}

export async function signOutCurrentUser() {
  const client = getClientOrError();
  if (!client.ok) return;
  await client.supabase.auth.signOut();
}
