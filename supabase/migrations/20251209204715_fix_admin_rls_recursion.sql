DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all user_stats" ON public.user_stats;
DROP POLICY IF EXISTS "Admins can view all evidence" ON public.evidence;
DROP POLICY IF EXISTS "Admins can view all leads" ON public.leads;
DROP POLICY IF EXISTS "Admins can view all user_reveals" ON public.user_reveals;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND is_hermes = true
  );
$$;

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can view all user_stats" ON public.user_stats
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can view all evidence" ON public.evidence
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can view all leads" ON public.leads
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can view all user_reveals" ON public.user_reveals
  FOR SELECT USING (public.is_admin());
