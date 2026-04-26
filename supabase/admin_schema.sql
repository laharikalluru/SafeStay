-- ============================================================
-- SafeStay — Admin Schema Extension
-- Run this entire file in Supabase SQL Editor
-- ============================================================

-- 1. Extend profiles role constraint to include 'admin'
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student', 'warden', 'admin'));

-- Add is_active column for account deactivation (idempotent)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- Add block_id column on profiles for block assignment
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS block_id uuid;

-- ============================================================
-- 2. NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  title text NOT NULL,
  message text,
  type text NOT NULL,
  read boolean DEFAULT false,
  link text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users see own notifications" ON public.notifications;
CREATE POLICY "Users see own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated can insert notifications" ON public.notifications;
CREATE POLICY "Authenticated can insert notifications" ON public.notifications
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- ============================================================
-- 3. BLOCKS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  capacity int,
  floors int,
  gender text DEFAULT 'female',
  warden_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read blocks" ON public.blocks;
CREATE POLICY "Authenticated read blocks" ON public.blocks
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated manage blocks" ON public.blocks;
CREATE POLICY "Authenticated manage blocks" ON public.blocks
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- 4. ROOMS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id uuid REFERENCES public.blocks(id) ON DELETE CASCADE,
  room_number text NOT NULL,
  floor int,
  capacity int DEFAULT 2,
  current_occupancy int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read rooms" ON public.rooms;
CREATE POLICY "Authenticated read rooms" ON public.rooms
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated manage rooms" ON public.rooms;
CREATE POLICY "Authenticated manage rooms" ON public.rooms
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- 5. ROOM ASSIGNMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.room_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  bed_number int,
  assigned_at timestamptz DEFAULT now(),
  vacated_at timestamptz
);

ALTER TABLE public.room_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read room_assignments" ON public.room_assignments;
CREATE POLICY "Authenticated read room_assignments" ON public.room_assignments
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated manage room_assignments" ON public.room_assignments;
CREATE POLICY "Authenticated manage room_assignments" ON public.room_assignments
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- 6. AUDIT LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users,
  actor_name text,
  action text NOT NULL,
  table_name text,
  record_id text,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read audit_logs" ON public.audit_logs;
CREATE POLICY "Authenticated read audit_logs" ON public.audit_logs
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated insert audit_logs" ON public.audit_logs;
CREATE POLICY "Authenticated insert audit_logs" ON public.audit_logs
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ============================================================
-- 7. SLA CONFIG
-- ============================================================
CREATE TABLE IF NOT EXISTS public.sla_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text UNIQUE NOT NULL,
  hours int NOT NULL,
  updated_by uuid REFERENCES auth.users,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.sla_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated read sla_config" ON public.sla_config;
CREATE POLICY "Authenticated read sla_config" ON public.sla_config
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated manage sla_config" ON public.sla_config;
CREATE POLICY "Authenticated manage sla_config" ON public.sla_config
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Seed default SLA values (upsert-safe)
INSERT INTO public.sla_config (category, hours)
VALUES
  ('water', 4),
  ('electricity', 4),
  ('food', 2),
  ('cleaning', 8),
  ('maintenance', 24),
  ('security', 1),
  ('laundry', 12),
  ('other', 48)
ON CONFLICT (category) DO NOTHING;

-- ============================================================
-- 8. Admin can read all profiles
-- ============================================================
DROP POLICY IF EXISTS "Wardens and admins read all profiles" ON public.profiles;
CREATE POLICY "Wardens and admins read all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM public.profiles p2
      WHERE p2.id = auth.uid()
        AND p2.role IN ('warden', 'admin')
    )
  );

DROP POLICY IF EXISTS "Admins update any profile" ON public.profiles;
CREATE POLICY "Admins update any profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM public.profiles p2
      WHERE p2.id = auth.uid() AND p2.role = 'admin'
    )
  )
  WITH CHECK (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM public.profiles p2
      WHERE p2.id = auth.uid() AND p2.role = 'admin'
    )
  );
