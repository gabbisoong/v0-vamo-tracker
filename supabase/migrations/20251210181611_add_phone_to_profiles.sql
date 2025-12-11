-- Add optional phone field to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.phone IS 'Optional user phone number';
