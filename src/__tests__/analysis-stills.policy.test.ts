import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');
const original = fs.readFileSync(path.join(root, 'supabase/migrations/20261230000001_analysis_stills_bucket.sql'), 'utf8');
const fix = fs.readFileSync(path.join(root, 'supabase/migrations/20261231000001_analysis_stills_coach_photo_consent.sql'), 'utf8');

describe('analysis stills coach photo consent migration', () => {
  it('does not rewrite the already-applied stills bucket migration', () => {
    expect(original).toContain('public.is_linked_coach((select auth.uid()), ((storage.foldername(name))[1])::uuid)');
    expect(original).not.toContain('coach_may_read_analysis_stills');
  });

  it('replaces the coach read with a fail-closed consent check', () => {
    expect(fix).toContain('CREATE OR REPLACE FUNCTION public.coach_may_read_analysis_stills');
    expect(fix).toContain('SECURITY DEFINER');
    expect(fix).toContain('SET search_path TO \'public\'');
    expect(fix).toContain('public.profile_is_under_18(p_player)');
    expect(fix).toContain('c.photo_consent IS TRUE');
    expect(fix).toContain('DROP POLICY IF EXISTS analysis_stills_coach_read ON storage.objects');
    expect(fix).toContain('public.coach_may_read_analysis_stills');
    expect(fix).toMatch(/REVOKE ALL ON FUNCTION public\.coach_may_read_analysis_stills\(uuid, uuid\) FROM PUBLIC, anon/);
    expect(fix).not.toMatch(/GRANT EXECUTE ON FUNCTION public\.coach_may_read_analysis_stills\(uuid, uuid\) TO [^;]*anon/);
  });

  it('keeps player, parent and adult-coach access on the original policies', () => {
    expect(original).toContain('analysis_stills_own_read');
    expect(original).toContain('analysis_stills_parent_read');
    expect(original).toContain('c.photo_consent is true');
    expect(fix).not.toContain('DROP POLICY IF EXISTS analysis_stills_own_read');
    expect(fix).not.toContain('DROP POLICY IF EXISTS analysis_stills_parent_read');
  });

  it('gates signed still URLs with stillsAllowed before the admin client reads the bucket', () => {
    const signed = fs.readFileSync(path.join(root, 'src/lib/reports/signed-stills.ts'), 'utf8');
    const load = fs.readFileSync(path.join(root, 'src/lib/reports/load.ts'), 'utf8');
    const session = fs.readFileSync(path.join(root, 'src/app/(dashboard)/sessions/[id]/page.tsx'), 'utf8');
    const parent = fs.readFileSync(path.join(root, 'src/app/(dashboard)/parent/progress/[childId]/session/[sessionId]/page.tsx'), 'utf8');
    expect(signed).toContain('if (!allow) return []');
    expect(load).toContain('stillsAllowed');
    expect(load).toContain('stillsJuniorFromLock');
    expect(session).toContain('stillsAllowed');
    expect(parent).toContain('stillsAllowed');
  });
});
