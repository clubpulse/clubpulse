-- Private bucket for analysis phase stills. Paths and timestamps live on analysis_results.result_json.stills.
-- Do not apply this from the reports branch; review and apply separately.
-- A failed still upload never blocks saving the analysis.
-- Junior stills stay private: the player, a verified linked parent, and a permitted linked coach.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('analysis-stills', 'analysis-stills', false, 1048576, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg'];

drop policy if exists analysis_stills_own_read on storage.objects;
create policy analysis_stills_own_read on storage.objects
  for select to authenticated
  using (bucket_id = 'analysis-stills' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists analysis_stills_own_write on storage.objects;
create policy analysis_stills_own_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'analysis-stills' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists analysis_stills_coach_read on storage.objects;
create policy analysis_stills_coach_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'analysis-stills'
    and public.is_linked_coach((select auth.uid()), ((storage.foldername(name))[1])::uuid)
  );

drop policy if exists analysis_stills_parent_read on storage.objects;
create policy analysis_stills_parent_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'analysis-stills'
    and exists (
      select 1
      from public.parent_child_links l
      join public.child_profiles c on c.id = l.child_id
      where l.parent_id = (select auth.uid())
        and l.verified_at is not null
        and c.linked_user_id = ((storage.foldername(name))[1])::uuid
        and c.photo_consent is true
    )
  );
