CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_hermes = true)
  );

CREATE POLICY "Admins can view all user_stats" ON public.user_stats
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_hermes = true)
  );

CREATE POLICY "Admins can view all evidence" ON public.evidence
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_hermes = true)
  );

CREATE POLICY "Admins can view all leads" ON public.leads
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_hermes = true)
  );

CREATE POLICY "Admins can view all user_reveals" ON public.user_reveals
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND is_hermes = true)
  );

CREATE OR REPLACE VIEW public.users_overview AS
SELECT
  s.user_id,
  u.email,
  s.streak,
  s.pineapples,
  s.last_commit_date,
  s.created_at
FROM public.user_stats s
JOIN auth.users u ON u.id = s.user_id;

ALTER VIEW public.users_overview OWNER TO postgres;

GRANT SELECT ON public.users_overview TO authenticated;
