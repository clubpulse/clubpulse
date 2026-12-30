import { analysisReport, netLabReport, parentReport, progressReport, squadReport } from '@/lib/reports/builders';
import { sessionProgressOf, sessionProgressReport } from '@/lib/reports/session-progress';
import { reportPlainText } from '@/lib/reports/model';
import { hasForbiddenMarks } from '@/lib/reports/text';
import { FIXTURE_CLIPS, FIXTURE_NET_LAB, FIXTURE_SQUAD, fixtureClip } from '@/lib/reports/fixtures';
import { renderReportPdf } from '@/lib/reports/document';

describe('report builders', () => {
  it('builds a single analysis report with mark, one fix and missing stills', () => {
    const doc = analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'batting', view: 'side', shot: 'Drive',
      overall: 74, speedKph: null, oneFix: 'Keep your head still through the shot.',
      metrics: [{ label: 'Head still', score: 74 }], coachNotes: [], stills: [], stillsSaved: false,
    });
    const text = reportPlainText(doc);
    expect(text).toContain('74');
    expect(text).toContain('Stills not available for this older clip.');
    expect(text).not.toContain('Release speed');
    expect(hasForbiddenMarks(text)).toBe(false);
  });

  it('includes release speed only when a reading exists', () => {
    const doc = analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'bowling', view: 'side', shot: null,
      overall: 70, speedKph: 118, oneFix: 'Land quieter.', metrics: [], coachNotes: [], stills: [], stillsSaved: false,
    });
    expect(reportPlainText(doc)).toContain('Release speed');
    expect(reportPlainText(doc)).toContain('118 km/h');
  });

  it('builds progress by kind and says when a trend needs three clips', () => {
    const one = progressReport({ playerName: 'Alex Player', clips: [fixtureClip({ id: 'a', overall: 60, createdAt: '2026-12-01T10:00:00Z' })] });
    expect(reportPlainText(one)).toContain('A trend needs at least three');
    const many = progressReport({ playerName: 'Alex Player', clips: FIXTURE_CLIPS });
    expect(reportPlainText(many)).toContain('Batting');
    expect(reportPlainText(many)).toContain('74');
  });

  it('builds a Net Lab report and writes Not yet for missing readings', () => {
    const doc = netLabReport({ playerName: 'Alex Player', session: FIXTURE_NET_LAB });
    const text = reportPlainText(doc);
    expect(text).toContain('Release');
    expect(text).toContain('Not yet');
    expect(text).toContain('112');
  });

  it('builds a squad report and a calm empty state', () => {
    expect(reportPlainText(squadReport({ coachName: 'Coach', rows: [] }))).toContain('No students yet.');
    const doc = squadReport({ coachName: 'Coach', rows: FIXTURE_SQUAD });
    expect(reportPlainText(doc)).toContain('U18');
    expect(reportPlainText(doc)).toContain('Wellness is never shown for under-18s.');
  });

  it('builds a parent summary with only that child', () => {
    const doc = parentReport({ childFirstName: 'Sam', clips: FIXTURE_CLIPS, latestFix: 'Keep your head still through the shot.' });
    const text = reportPlainText(doc);
    expect(text).toContain('Sam');
    expect(text).not.toMatch(/Alex|squad|ranking/i);
    expect(text).not.toMatch(/mood|soreness|check-in/i);
  });

  it('builds session progress with comparison, one fix and a 5-clip story', () => {
    const progress = sessionProgressOf(FIXTURE_CLIPS, 'c5');
    expect(progress?.comparison).not.toBeNull();
    expect(progress?.progressionEmpty).toBeNull();
    const doc = sessionProgressReport({ playerName: 'Alex Player', progress });
    const text = reportPlainText(doc);
    expect(text).toContain('What improved');
    expect(text).toContain('One fix');
    expect(text).toContain('Last five clips');
  });

  it('shows honest empty states when there are fewer than 2 or 5 clips', () => {
    const two = sessionProgressOf(FIXTURE_CLIPS.slice(0, 2), 'c5');
    expect(two?.progressionEmpty).toBe('Film 3 more sessions to see your 5-clip progression.');
    const one = sessionProgressOf(FIXTURE_CLIPS.slice(0, 1), 'c5');
    expect(one?.compareEmpty).toBe('Film another session of this kind to compare.');
  });

  it('puts best and latest stills on the progress report, and an honest empty state when they are missing', () => {
    const missing = progressReport({ playerName: 'Alex Player', clips: FIXTURE_CLIPS });
    expect(reportPlainText(missing)).toContain('Best and latest key-phase stills');
    expect(reportPlainText(missing)).toContain('Stills not available for this older clip.');
  });

  it('compares the One Fix phase stills on the session progress report', () => {
    const progress = sessionProgressOf(FIXTURE_CLIPS, 'c5');
    const doc = sessionProgressReport({ playerName: 'Alex Player', progress });
    const text = reportPlainText(doc);
    expect(text).toContain('One Fix phase');
    expect(text).toContain('Stills not available for this older clip.');
  });

  it('renders a PDF with no emoji in the document text', async () => {
    const doc = analysisReport({
      playerName: 'Alex Player', createdAt: '2026-12-20T10:00:00Z', mode: 'batting', view: 'side', shot: 'Drive',
      overall: 74, speedKph: null, oneFix: 'Keep your head still.', metrics: [], coachNotes: [], stills: [], stillsSaved: false,
    });
    const bytes = await renderReportPdf(doc);
    expect(Buffer.from(bytes.slice(0, 4)).toString()).toBe('%PDF');
    expect(hasForbiddenMarks(reportPlainText(doc))).toBe(false);
  });
});
