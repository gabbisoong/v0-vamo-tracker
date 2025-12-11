-- Add social links and timezone to profiles for team feature
-- Social links: LinkedIn, GitHub, Twitter/X
-- Timezone: for displaying local time on team page

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS linkedin_url TEXT DEFAULT NULL;

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS github_url TEXT DEFAULT NULL;

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS twitter_url TEXT DEFAULT NULL;

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT NULL;

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT NULL;

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS location TEXT DEFAULT NULL;

-- Add comments for documentation
COMMENT ON COLUMN public.profiles.linkedin_url IS 'LinkedIn profile URL';
COMMENT ON COLUMN public.profiles.github_url IS 'GitHub profile URL';
COMMENT ON COLUMN public.profiles.twitter_url IS 'Twitter/X profile URL';
COMMENT ON COLUMN public.profiles.timezone IS 'User timezone (e.g. America/New_York)';
COMMENT ON COLUMN public.profiles.role IS 'User role/title (e.g. Product Manager)';
COMMENT ON COLUMN public.profiles.location IS 'User location (e.g. New York, NY)';
