-- Objects the repository migrations assume already exist, because production created them outside the migration files
-- (see src/__tests__/sql/view-rls-bootstrap.sql for the same list). A fresh local Supabase already has auth and storage.
-- FIDELITY GAP: production's row-level-security policies on public.profiles are not in the repository. The policies here
-- (own row only; the server uses the service role) are a stand-in, not a copy.

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  display_name text,
  email text,
  avatar_url text,
  phone text,
  location text,
  is_active boolean DEFAULT true,
  date_of_birth date
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles: own row" ON public.profiles;
CREATE POLICY "profiles: own row" ON public.profiles FOR ALL TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
