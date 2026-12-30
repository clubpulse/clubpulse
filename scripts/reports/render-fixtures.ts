// Render synthetic fixture PDFs for review. No production data.

import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { renderReportPdf } from '../../src/lib/reports/document';
import { analysisReport, netLabReport, parentReport, progressReport, squadReport } from '../../src/lib/reports/builders';
import { sessionProgressOf, sessionProgressReport } from '../../src/lib/reports/session-progress';
import { FIXTURE_CLIPS, FIXTURE_NET_LAB, FIXTURE_SQUAD } from '../../src/lib/reports/fixtures';

async function main() {
  const out = process.argv[2] ?? '/opt/cursor/artifacts/pdfs';
  mkdirSync(out, { recursive: true });
  const docs = [
    analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'batting', view: 'side', shot: 'Drive',
      overall: 74, speedKph: 0, oneFix: 'Keep your head still through the shot.',
      metrics: [{ label: 'Head still', score: 74 }, { label: 'Balance', score: 68 }], coachNotes: ['Watch the ball onto the bat.'],
      stills: [], stillsSaved: false,
    }),
    analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'batting', view: 'side', shot: 'Drive',
      overall: null, speedKph: null, oneFix: null, metrics: [], coachNotes: [], stills: [], stillsSaved: false,
    }),
    progressReport({ playerName: 'Alex Player', clips: FIXTURE_CLIPS }),
    progressReport({ playerName: 'Alex Player', clips: [] }),
    netLabReport({ playerName: 'Alex Player', session: FIXTURE_NET_LAB }),
    netLabReport({ playerName: 'Alex Player', session: null }),
    squadReport({ coachName: 'Coach Example', rows: FIXTURE_SQUAD }),
    squadReport({ coachName: 'Coach Example', rows: [] }),
    parentReport({ childFirstName: 'Sam', clips: FIXTURE_CLIPS, latestFix: 'Keep your head still through the shot.' }),
    parentReport({ childFirstName: 'Sam', clips: [], latestFix: null }),
    sessionProgressReport({ playerName: 'Alex Player', progress: sessionProgressOf(FIXTURE_CLIPS, 'c5') }),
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
