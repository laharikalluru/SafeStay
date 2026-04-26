-- ============================================================
-- SafeStay — Complete Migration File
-- Run this ONCE in Supabase SQL Editor (idempotent)
-- ============================================================

-- ============================================================
-- SECTION 1: Ensure required profile columns exist
-- ============================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS block_id uuid,
  ADD COLUMN IF NOT EXISTS room_id uuid,
  ADD COLUMN IF NOT EXISTS bed_number int,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';

-- Safe-add the constraint only if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_status_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_status_check
      CHECK (status IN ('active', 'pending_approval', 'inactive'));
  END IF;
END;
$$;

-- Back-fill status where null
UPDATE public.profiles
SET status = CASE
  WHEN role = 'warden' THEN COALESCE(status, 'active')
  ELSE COALESCE(status, 'active')
END
WHERE status IS NULL;

-- ============================================================
-- SECTION 2: Add block_id to feature tables (Safe)
-- ============================================================
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'complaints') THEN
    ALTER TABLE public.complaints ADD COLUMN IF NOT EXISTS block_id uuid;
  END IF;
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'outpasses') THEN
    ALTER TABLE public.outpasses ADD COLUMN IF NOT EXISTS block_id uuid;
  END IF;
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'health_reports') THEN
    ALTER TABLE public.health_reports ADD COLUMN IF NOT EXISTS block_id uuid;
  END IF;
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'feedback') THEN
    ALTER TABLE public.feedback ADD COLUMN IF NOT EXISTS block_id uuid;
  END IF;
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'emergency_alerts') THEN
    ALTER TABLE public.emergency_alerts ADD COLUMN IF NOT EXISTS block_id uuid;
  END IF;
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'visitors') THEN
    ALTER TABLE public.visitors ADD COLUMN IF NOT EXISTS block_id uuid;
  END IF;
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'announcements') THEN
    ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS block_id uuid;
  END IF;
END;
$$;

-- ============================================================
-- SECTION 3: Clean up profiles RLS — drop ALL existing policies
--            then recreate clean JWT-based ones (no recursion)
-- ============================================================
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
  END LOOP;
END;
$$;

-- Students read own row
CREATE POLICY "Users read own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- Students insert own row at registration
CREATE POLICY "Users insert own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Students update own row
CREATE POLICY "Users update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Wardens read all profiles (JWT-based, no recursion)
CREATE POLICY "Wardens read all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'warden'
);

-- Admins read all profiles (JWT-based, no recursion)
CREATE POLICY "Admin read all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);

-- Admins update any profile (activate/deactivate, edit)
CREATE POLICY "Admin update all profiles"
ON public.profiles FOR UPDATE
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
)
WITH CHECK (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);

-- ============================================================
-- SECTION 4: Tighten RLS on blocks, rooms, room_assignments, sla_config
--            Only admins can write; all authenticated can read
-- ============================================================

-- BLOCKS
DROP POLICY IF EXISTS "Authenticated read blocks"      ON public.blocks;
DROP POLICY IF EXISTS "Authenticated manage blocks"    ON public.blocks;
DROP POLICY IF EXISTS "Admins full CRUD on blocks"     ON public.blocks;
DROP POLICY IF EXISTS "Wardens and students read blocks" ON public.blocks;

CREATE POLICY "Admins full CRUD on blocks"
ON public.blocks FOR ALL
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
)
WITH CHECK (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);

CREATE POLICY "Authenticated read blocks"
ON public.blocks FOR SELECT
TO authenticated
USING (true);

-- ROOMS
DROP POLICY IF EXISTS "Authenticated read rooms"       ON public.rooms;
DROP POLICY IF EXISTS "Authenticated manage rooms"     ON public.rooms;
DROP POLICY IF EXISTS "Admins full CRUD on rooms"      ON public.rooms;
DROP POLICY IF EXISTS "Authenticated users read rooms" ON public.rooms;

CREATE POLICY "Admins full CRUD on rooms"
ON public.rooms FOR ALL
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
)
WITH CHECK (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);

CREATE POLICY "Authenticated read rooms"
ON public.rooms FOR SELECT
TO authenticated
USING (true);

-- ROOM ASSIGNMENTS
DROP POLICY IF EXISTS "Authenticated read room_assignments"       ON public.room_assignments;
DROP POLICY IF EXISTS "Authenticated manage room_assignments"     ON public.room_assignments;
DROP POLICY IF EXISTS "Admins full CRUD on room_assignments"      ON public.room_assignments;
DROP POLICY IF EXISTS "Authenticated users read room_assignments" ON public.room_assignments;

CREATE POLICY "Admins full CRUD on room_assignments"
ON public.room_assignments FOR ALL
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
)
WITH CHECK (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);

CREATE POLICY "Authenticated read room_assignments"
ON public.room_assignments FOR SELECT
TO authenticated
USING (true);

-- SLA CONFIG
DROP POLICY IF EXISTS "Authenticated read sla_config"    ON public.sla_config;
DROP POLICY IF EXISTS "Authenticated manage sla_config"  ON public.sla_config;
DROP POLICY IF EXISTS "Admins manage SLA config"         ON public.sla_config;
DROP POLICY IF EXISTS "Authenticated users read SLA config" ON public.sla_config;
DROP POLICY IF EXISTS "Authenticated read SLA config"    ON public.sla_config;

CREATE POLICY "Admins manage SLA config"
ON public.sla_config FOR ALL
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
)
WITH CHECK (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);

CREATE POLICY "Authenticated read SLA config"
ON public.sla_config FOR SELECT
TO authenticated
USING (true);

-- ============================================================
-- SECTION 5: Grant admin SELECT access to complaints & outpasses
-- ============================================================
DROP POLICY IF EXISTS "Admin reads all complaints" ON public.complaints;
CREATE POLICY "Admin reads all complaints"
ON public.complaints FOR SELECT
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);

DROP POLICY IF EXISTS "Admin reads all outpasses" ON public.outpasses;
CREATE POLICY "Admin reads all outpasses"
ON public.outpasses FOR SELECT
TO authenticated
USING (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);

-- ============================================================
-- SECTION 6: Default SLA config seed (upsert-safe)
-- ============================================================
INSERT INTO public.sla_config (category, hours)
VALUES
  ('water',       4),
  ('electricity', 4),
  ('food',        2),
  ('cleaning',    8),
  ('maintenance', 24),
  ('security',    1),
  ('laundry',     12),
  ('other',       48)
ON CONFLICT (category) DO NOTHING;

-- ============================================================
-- SECTION 7: Audit logs — allow authenticated insert
-- ============================================================
DROP POLICY IF EXISTS "Authenticated insert audit_logs" ON public.audit_logs;
CREATE POLICY "Authenticated insert audit_logs"
ON public.audit_logs FOR INSERT
TO authenticated
WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated read audit_logs" ON public.audit_logs;
CREATE POLICY "Authenticated read audit_logs"
ON public.audit_logs FOR SELECT
TO authenticated
USING (true);

-- ============================================================
-- SECTION 8: Notifications — allow insert for warden→student notify
-- ============================================================
DROP POLICY IF EXISTS "Authenticated can insert notifications" ON public.notifications;
CREATE POLICY "Authenticated can insert notifications"
ON public.notifications FOR INSERT
TO authenticated
WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users see own notifications" ON public.notifications;
CREATE POLICY "Users see own notifications"
ON public.notifications FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications"
ON public.notifications FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);
