-- Add bio column to profiles table

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS bio text;

-- Add index for faster profile lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
