-- Applied after every repository migration, as the last file of the throwaway stack.
-- club_members.role is the user_role enum from baseline.sql, as in production, so the older text check no longer applies.
-- Production's club_id foreign key points at public.clubs, which the migrations create after club_members, so it is added here.
-- joined_at / is_active / is_junior come from the repository migrations. Nothing here changes production.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'club_members_club_id_fkey' AND conrelid = 'public.club_members'::regclass) THEN
    ALTER TABLE public.club_members ADD CONSTRAINT club_members_club_id_fkey FOREIGN KEY (club_id) REFERENCES public.clubs(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Two triggers on public.profiles that production has and no repository migration attaches (verified from pg_trigger on 2026-12-28).
-- Their functions are created by the repository migrations (update_updated_at: 20260928000001; create_wallet_for_new_user: 20261122000011).
DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
-- on_profile_created (create_wallet_for_new_user writes public.creds_wallets, defined in baseline.sql from the production catalogue).
DROP TRIGGER IF EXISTS on_profile_created ON public.profiles;
CREATE TRIGGER on_profile_created AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.create_wallet_for_new_user();

-- Production attaches create_wallet_for_user to auth.users twice (on_auth_user_created and on_auth_user_created_wallet); the repository creates the second.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_wallet_for_user();
