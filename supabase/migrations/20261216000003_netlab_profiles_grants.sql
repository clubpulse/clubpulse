-- Net Lab profiles: a signed-in person may change only their batting hand. No other column can be updated, and no row can be deleted or truncated,
-- from the client. The server (service role) keeps full access. Narrows grants only; no data changes.
REVOKE UPDATE, DELETE, TRUNCATE ON public.netlab_profiles FROM authenticated;
GRANT UPDATE (batting_hand) ON public.netlab_profiles TO authenticated;
