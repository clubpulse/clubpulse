// Render synthetic fixture PDFs for review. No production data.

import { execFileSync } from 'child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { renderReportPdf } from '../../src/lib/reports/document';
import { analysisReport, measureOnStill, netLabReport, parentReport, progressReport, squadReport } from '../../src/lib/reports/builders';
import { wellnessReport } from '../../src/lib/reports/wellness';
import { FIXTURE_WELLNESS_ENOUGH, FIXTURE_WELLNESS_JUNIOR, FIXTURE_WELLNESS_SHORT } from '../../src/lib/reports/fixtures';
import { sessionProgressOf, sessionProgressReport } from '../../src/lib/reports/session-progress';
import { FIXTURE_CLIPS, FIXTURE_NET_LAB, FIXTURE_SQUAD, fixtureClip } from '../../src/lib/reports/fixtures';

function fixtureJpeg(label: string, out: string, fault = false): Uint8Array {
  const crop = 'crop=660:720:320:0';
  const highlight = fault ? `${crop},drawbox=x=110:y=168:w=70:h=62:color=0xC6FF1A@0.55:t=3` : crop;
  execFileSync('ffmpeg', [
    '-y', '-i', 'public/site/media/net-clip-pose.png',
    '-vf', highlight,
    '-frames:v', '1', out,
  ], { stdio: 'ignore' });
  return new Uint8Array(readFileSync(out));
}

async function main() {
  const out = process.argv[2] ?? '/opt/cursor/artifacts/pdfs';
  mkdirSync(out, { recursive: true });
  const stillDir = join(out, 'stills');
  mkdirSync(stillDir, { recursive: true });
  const stance = fixtureJpeg('Stance', join(stillDir, 'stance.jpg'));
  const lift = fixtureJpeg('Bat-lift', join(stillDir, 'lift.jpg'));
  const contact = fixtureJpeg('Contact', join(stillDir, 'contact.jpg'), true);
  const prev = fixtureJpeg('Worst', join(stillDir, 'prev.jpg'), true);
  const now = fixtureJpeg('Best', join(stillDir, 'now.jpg'));
  const battingStills = [
    { label: 'Stance', jpeg: stance, caption: 'Set position before the trigger.', time: '0.40 s' },
    { label: 'Bat-lift', jpeg: lift, caption: 'Top of the bat-lift or trigger.', time: '0.82 s' },
    { label: 'Ball on bat', jpeg: contact, caption: 'The ball meets the bat.', lookFor: 'What to look for: Head still. Keep your head still through the shot.', time: '1.10 s' },
  ];
  const longClips = [
    fixtureClip({ id: 'c7', overall: 79, createdAt: '2026-12-24T10:00:00Z', sessionId: 's4' }),
    fixtureClip({ id: 'c6', overall: 76, createdAt: '2026-12-22T10:00:00Z', sessionId: 's4' }),
    ...FIXTURE_CLIPS,
    fixtureClip({ id: 'c0', overall: 54, createdAt: '2026-12-08T10:00:00Z', sessionId: 's0' }),
  ];
  const docs = [
    analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'batting', view: 'side', shot: 'Drive',
      overall: 74, speedKph: 0, oneFix: 'Keep your head still through the shot.',
      previousFix: 'Watch the ball onto the bat.', ownAverage: 68,
      metrics: [
        { key: 'headLevel', label: 'Eyes level at stance', score: 88, value: 4, unit: 'deg', ideal: [0, 8], readFrom: 'Stance' },
        { key: 'headStability', label: 'Head stability', score: 74, value: 0.11, unit: '', ideal: [0, 0.15], readFrom: 'Contact window' },
        { key: 'balance', label: 'Balanced base', score: 68, value: 0.22, unit: '', ideal: [0, 0.25], readFrom: 'Downswing through 0.3s after contact' },
        { key: 'batSwingPlane', label: 'Bat angle from vertical', score: 81, value: 14, unit: 'deg', ideal: [0, 20], readFrom: 'Downswing to contact' },
        { key: 'headOverFront', label: 'Head over the front foot', score: 72, value: 0.18, unit: '', ideal: [0, 0.2], readFrom: 'Contact' },
        { key: 'shoulderLevel', label: 'Shoulder alignment', score: 66, value: 6, unit: 'deg', ideal: [0, 8], readFrom: 'Contact' },
        { key: 'eyesOnBall', label: 'Eyes on the ball at contact', score: null, excused: true, unit: 'deg', ideal: [0, 25], readFrom: 'Contact' },
      ],
      coachNotes: ['Watch the ball onto the bat.'],
      stills: battingStills, stillsSaved: true,
    }),
    analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'batting', view: 'side', shot: 'Drive',
      overall: null, speedKph: null, oneFix: null, metrics: [], coachNotes: [], stills: [], stillsSaved: false,
    }),
    progressReport({
      playerName: 'Alex Player', clips: FIXTURE_CLIPS,
      bestStill: { label: 'Ball on bat', jpeg: contact, caption: 'Best clip. Ball on bat.', measure: measureOnStill('Ball on bat', FIXTURE_CLIPS[0].metrics) },
      latestStill: { label: 'Ball on bat', jpeg: now, caption: 'Latest clip. Ball on bat.', measure: measureOnStill('Ball on bat', FIXTURE_CLIPS[0].metrics) },
      contactStills: [...FIXTURE_CLIPS].reverse().map((c) => ({ label: 'Ball on bat', jpeg: contact, caption: `Mark ${c.overall}`, measure: measureOnStill('Ball on bat', c.metrics) })),
    }),
    progressReport({ playerName: 'Alex Player', clips: longClips, bestStill: { label: 'Ball on bat', jpeg: contact, caption: 'Best clip. Ball on bat.', measure: measureOnStill('Ball on bat', longClips[0].metrics) }, latestStill: { label: 'Ball on bat', jpeg: now, caption: 'Latest clip. Ball on bat.', measure: measureOnStill('Ball on bat', longClips[0].metrics) }, contactStills: [...longClips].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-8).map((c) => ({ label: 'Ball on bat', jpeg: contact, caption: `Mark ${c.overall}`, measure: measureOnStill('Ball on bat', c.metrics) })) }),
    progressReport({ playerName: 'Alex Player', clips: [] }),
    netLabReport({ playerName: 'Alex Player', session: FIXTURE_NET_LAB }),
    netLabReport({ playerName: 'Alex Player', session: null }),
    netLabReport({ playerName: 'Alex Player', session: { ...FIXTURE_NET_LAB, balls: FIXTURE_NET_LAB.balls.map((b) => ({ ...b, ballSpeedKph: null })) } }),
    squadReport({ coachName: 'Coach Example', rows: FIXTURE_SQUAD }),
    squadReport({ coachName: 'Coach Example', rows: [] }),
    parentReport({ childFirstName: 'Sam', clips: FIXTURE_CLIPS, latestFix: 'Keep your head still through the shot.' }),
    parentReport({ childFirstName: 'Sam', clips: [], latestFix: null }),
    sessionProgressReport({
      playerName: 'Alex Player',
      progress: sessionProgressOf(FIXTURE_CLIPS, 'c5'),
      sessionClips: FIXTURE_CLIPS.filter((c) => c.sessionId === 's3'),
      previousSessionClips: FIXTURE_CLIPS.filter((c) => c.sessionId === 's2'),
      bestStill: { label: 'Ball on bat', jpeg: now, caption: 'Best ball. Ball on bat.', measure: measureOnStill('Ball on bat', FIXTURE_CLIPS[0].metrics) },
      worstStill: { label: 'Ball on bat', jpeg: prev, caption: 'Worst ball. Ball on bat.', measure: measureOnStill('Ball on bat', FIXTURE_CLIPS[1].metrics) },
    }),
    sessionProgressReport({ playerName: 'Alex Player', progress: sessionProgressOf(FIXTURE_CLIPS.slice(0, 2), 'c5') }),
    wellnessReport(FIXTURE_WELLNESS_ENOUGH),
    wellnessReport(FIXTURE_WELLNESS_SHORT),
    wellnessReport(FIXTURE_WELLNESS_JUNIOR),
  ];
  const names = [
    'analysis', 'analysis-empty', 'progress', 'progress-long', 'progress-empty', 'net-lab', 'net-lab-empty', 'net-lab-no-speed',
    'squad', 'squad-empty', 'parent', 'parent-empty', 'session-progress', 'session-progress-short',
    'wellness-enough', 'wellness-short', 'wellness-junior',
  ];
  for (let i = 0; i < docs.length; i += 1) {
    const file = join(out, `${names[i]}.pdf`);
    writeFileSync(file, await renderReportPdf(docs[i]));
    console.log(file);
  }
}

void main();
