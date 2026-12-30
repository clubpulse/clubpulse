-- Private bucket for the three batting phase stills (Stance, Bat-lift, Contact).
-- Paths live on analysis_results.result_json.stills. Do not apply this from the reports branch;
-- review and apply separately. A failed still upload never blocks saving the analysis.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('analysis-stills', 'analysis-stills', false, 524288, array['image/jpeg'])
on conflict (id) do nothing;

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
