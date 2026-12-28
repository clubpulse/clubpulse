import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('Net Lab on the phone', () => {
  const screen = read('expo/app/analyse.tsx');
  const lab = read('expo/components/net-lab/NetLab.tsx');
  const upload = read('expo/lib/net-lab.ts');
  const diagrams = read('expo/components/net-lab/Diagrams.tsx');

  it('lives inside Analyse, next to Technique, with the same choices as the website', () => {
    expect(screen).toContain('Technique');
    expect(screen).toContain('Net Lab');
    expect(read('expo/lib/menu.ts')).toContain("route: '/analyse'");
    expect(read('expo/app/_layout.tsx')).toContain('name="analyse"');
    expect(lab).toContain('1 over');
    expect(lab).toContain('3 overs');
    expect(lab).toContain('5 overs');
    expect(lab).toContain('Open');
    expect(lab).toContain('RHB');
    expect(lab).toContain('LHB');
    expect(lab).toContain('Behind bowler');
    expect(lab).toContain('Behind batter');
  });

  it('uploads with the signed token and deletes the temporary file once that succeeds', () => {
    expect(upload).toContain('uploadToSignedUrl');
    expect(upload).toContain('/api/net-lab/balls/${prep.ballId}/analyse');
    const uploadAt = upload.indexOf('uploadToSignedUrl');
    const deleteAt = upload.indexOf('await deleteAsync');
    expect(deleteAt).toBeGreaterThan(uploadAt);
    expect(upload.slice(uploadAt, deleteAt)).toContain('analyse');
  });

  it('shows the simulated card, pitch, wagon and a ball replay', () => {
    expect(lab).toContain('Runs');
    expect(lab).toContain('Wickets');
    expect(lab).toContain('Run rate');
    expect(lab).toContain('PitchMap');
    expect(lab).toContain('WagonWheel');
    expect(diagrams).toContain('Simulated / projected');
    expect(lab).toContain('<LowerThird releaseKph={current.ballSpeedKph}');
    const nativeThird = fs.readFileSync(path.join(__dirname, '..', '..', 'expo/components/net-lab/LowerThird.tsx'), 'utf8');
    const webThird = fs.readFileSync(path.join(__dirname, '..', '..', 'src/components/analyse/LowerThird.tsx'), 'utf8');
    // web and native say the same thing: an estimate, never "release speed"
    for (const src of [nativeThird, webThird]) {
      expect(src).toContain('Estimated pace');
      expect(src).not.toMatch(/>Release speed</);
      expect(src).not.toContain('Release speed');
    }
    expect(lab).toContain('Shot speed');
    expect(lab).toContain('Projected runs');
    expect(lab).toContain('Mark wicket');
    expect(lab).toContain('Delete session');
    expect(lab).toContain('Delete this ball');
  });

  it('does not draw emoji in the new screens', () => {
    for (const file of [screen, lab, upload, diagrams, read('expo/components/TechniqueFrame.tsx')]) {
      expect(file).not.toMatch(EMOJI);
    }
  });
});

describe('Net Lab on the website', () => {
  const analyse = read('src/components/analyse/AnalyseClient.tsx');
  it('replaces the ball tracking tab instead of adding a second one', () => {
    expect(analyse).not.toContain('Net Lab');
    expect(analyse).toContain('NetLabClient');
    expect(analyse).not.toContain('Ball Tracking');
    expect(analyse).not.toContain('BallTrackClient');
    expect(read('src/lib/net-lab/tracker.ts')).toContain('NET_LAB_TRACKER_URL');
    expect(read('src/components/analyse/NetLabClient.tsx')).not.toContain('NET_LAB_TRACKER');
  });
});

describe('Net Lab migration', () => {
  const sql = read('supabase/migrations/20261211000002_net_lab.sql');

  it('adds the private tables, the bucket, row policies and the parent check', () => {
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.net_lab_sessions');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.net_lab_balls');
    expect(sql).toContain("'net-lab-clips'");
    expect(sql).toContain('public = false');
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('net_lab_may_store');
    expect(sql).toContain('guardian_consents');
    expect(sql).toContain('general_participation');
    expect(sql).toContain('FOR DELETE TO authenticated');
    expect(sql).not.toContain('GRANT SELECT, INSERT, UPDATE, DELETE ON public.net_lab_sessions TO anon');
  });
});
