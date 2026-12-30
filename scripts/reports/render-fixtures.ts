// Render synthetic fixture PDFs for review. No production data.

import { execFileSync } from 'child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { renderReportPdf } from '../../src/lib/reports/document';
import { analysisReport, netLabReport, parentReport, progressReport, squadReport } from '../../src/lib/reports/builders';
import { sessionProgressOf, sessionProgressReport } from '../../src/lib/reports/session-progress';
import { FIXTURE_CLIPS, FIXTURE_NET_LAB, FIXTURE_SQUAD } from '../../src/lib/reports/fixtures';

function fixtureJpeg(label: string, out: string): Uint8Array {
  execFileSync('ffmpeg', [
    '-y', '-i', join(process.cwd(), 'public/site/media/net-clip.jpg'),
    '-vf', `scale=480:-2,drawtext=text='${label}':fontcolor=0xF5F4EF:fontsize=28:x=16:y=16:box=1:boxcolor=0x0A1024@0.7:boxborderw=8`,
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
  const contact = fixtureJpeg('Contact', join(stillDir, 'contact.jpg'));
  const prev = fixtureJpeg('Previous', join(stillDir, 'prev.jpg'));
  const now = fixtureJpeg('This session', join(stillDir, 'now.jpg'));
  const battingStills = [
    { label: 'Stance', jpeg: stance, caption: 'Stance. Keep your head still through the shot.', lookFor: 'What to look for: Head still. Keep your head still through the shot.' },
    { label: 'Bat-lift', jpeg: lift, caption: 'Bat-lift. Keep your head still through the shot.', lookFor: 'What to look for: Head still. Keep your head still through the shot.' },
    { label: 'Ball on bat', jpeg: contact, caption: 'Ball on bat. Keep your head still through the shot.', lookFor: 'What to look for: Head still. Keep your head still through the shot.' },
  ];
  const docs = [
    analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'batting', view: 'side', shot: 'Drive',
      overall: 74, speedKph: 0, oneFix: 'Keep your head still through the shot.',
      metrics: [{ label: 'Head still', score: 74 }, { label: 'Balance', score: 68 }], coachNotes: ['Watch the ball onto the bat.'],
      stills: battingStills, stillsSaved: true,
    }),
    analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'batting', view: 'side', shot: 'Drive',
      overall: null, speedKph: null, oneFix: null, metrics: [], coachNotes: [], stills: [], stillsSaved: false,
    }),
    progressReport({
      playerName: 'Alex Player', clips: FIXTURE_CLIPS,
      bestStill: { label: 'Ball on bat', jpeg: contact, caption: 'Best clip. Ball on bat.' },
      latestStill: { label: 'Ball on bat', jpeg: now, caption: 'Latest clip. Ball on bat.' },
    }),
    progressReport({ playerName: 'Alex Player', clips: [] }),
    netLabReport({ playerName: 'Alex Player', session: FIXTURE_NET_LAB }),
    netLabReport({ playerName: 'Alex Player', session: null }),
    squadReport({ coachName: 'Coach Example', rows: FIXTURE_SQUAD }),
    squadReport({ coachName: 'Coach Example', rows: [] }),
    parentReport({ childFirstName: 'Sam', clips: FIXTURE_CLIPS, latestFix: 'Keep your head still through the shot.' }),
    parentReport({ childFirstName: 'Sam', clips: [], latestFix: null }),
    sessionProgressReport({
      playerName: 'Alex Player',
      progress: sessionProgressOf(FIXTURE_CLIPS, 'c5'),
      previousStill: { label: 'Ball on bat', jpeg: prev },
      currentStill: { label: 'Ball on bat', jpeg: now },
      thumbs: FIXTURE_CLIPS.map((c, i) => ({ label: `Clip ${c.id}`, jpeg: i % 2 ? prev : now })),
    }),
    sessionProgressReport({ playerName: 'Alex Player', progress: sessionProgressOf(FIXTURE_CLIPS.slice(0, 2), 'c5') }),
  ];
  const names = [
    'analysis', 'analysis-empty', 'progress', 'progress-empty', 'net-lab', 'net-lab-empty',
    'squad', 'squad-empty', 'parent', 'parent-empty', 'session-progress', 'session-progress-short',
  ];
  for (let i = 0; i < docs.length; i += 1) {
    const file = join(out, `${names[i]}.pdf`);
    writeFileSync(file, await renderReportPdf(docs[i]));
    console.log(file);
  }
}

void main();
