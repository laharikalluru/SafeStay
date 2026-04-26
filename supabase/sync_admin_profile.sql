-- Run this in your Supabase SQL Editor to sync your Admin account
-- from the auth.users system into the public.profiles table so it shows up in the dashboard.

INSERT INTO public.profiles (id, full_name, role, email, status, is_active)
SELECT 
  id, 
  COALESCE(raw_user_meta_data->>'full_name', 'System Admin'), 
  'admin', 
  email, 
  'active', 
  true
FROM auth.users
WHERE raw_user_meta_data->>'role' = 'admin'
ON CONFLICT (id) DO UPDATE 
SET 
  role = 'admin',
  is_active = true,
  status = 'active';
