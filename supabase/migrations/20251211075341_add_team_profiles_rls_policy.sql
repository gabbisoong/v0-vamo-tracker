-- Allow all authenticated users to view profiles for team page
-- This enables the team directory feature while maintaining that
-- users can only update their own profile

-- Drop existing policy if it exists (to allow re-running)
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;

-- Create new policy for viewing all profiles
CREATE POLICY "Authenticated users can view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);
