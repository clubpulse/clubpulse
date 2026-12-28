-- Applied after every repository migration, as the last file of the throwaway stack.
-- Production's club_members.role holds player, coach, club_admin and the other user_role values. The migration that created
-- the table still carries an older text check (member, admin, coach, volunteer) that production no longer uses.
-- Same adjustment the real-Postgres harness makes (src/__tests__/sql/view-rls.sql). FIDELITY GAP: production's exact column type is not in the repo.
ALTER TABLE public.club_members DROP CONSTRAINT IF EXISTS club_members_role_check;
