// Pure builders for the five downloadable reports. They take already-loaded, already-authorised data.

import { describeKind, progressByKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { oneFixOf } from '@/lib/coach/simple-read';
import type { NetLabBall, NetLabSession } from '@/lib/net-lab/model';
import type { ReportDoc, ReportStill } from './model';
import { lookForLine, stillCaption } from './still-copy';
import { STILL_KEYS, STILLS_MISSING, keyPhaseFor, phaseLabel, stillsOf, type SavedStills, type StillKey } from './stills';
import { dayLabel, fileSafe, plainReportText } from './text';

export type AnalysisReportInput = {
  playerName: string;
  createdAt: string;
  mode: string | null;
  view: string | null;
  shot: string | null;
  overall: number | null;
  speedKph: number | null;
  oneFix: string | null;
  metrics: Array<{ label: string; score: number | null }>;
  coachNotes: string[];
  stills: ReportStill[];
  stillsSaved: boolean;
};

export function analysisReport(input: AnalysisReportInput): ReportDoc {
  const name = plainReportText(input.playerName, 'Player');
  const date = dayLabel(input.createdAt);
  const kind = [input.mode === 'bowling' ? 'Bowling' : input.mode === 'batting' ? 'Batting' : 'Technique', input.shot, input.view === 'front' ? 'front-on' : input.view ? 'side-on' : null].filter(Boolean).join(', ');
  const blocks: ReportDoc['blocks'] = [
    { type: 'para', text: kind || 'Technique' },
    { type: 'stat', label: 'Mark', value: input.overall == null ? 'Not saved' : String(Math.round(input.overall)) },
  ];
  if (typeof input.speedKph === 'number' && Number.isFinite(input.speedKph) && input.speedKph > 0) {
    blocks.push({ type: 'stat', label: 'Release speed', value: `${Math.round(input.speedKph)} km/h` });
  }
  blocks.push({ type: 'heading', text: 'Phase stills' });
  if (!input.stillsSaved) blocks.push({ type: 'empty', text: STILLS_MISSING });
  else blocks.push({ type: 'stills', items: input.stills, empty: STILLS_MISSING });
  blocks.push({ type: 'heading', text: 'One fix' });
  blocks.push({ type: 'para', text: input.oneFix ?? 'No fix was saved for this clip.' });
  if (input.metrics.length) {
    blocks.push({ type: 'heading', text: 'Measures' });
    blocks.push({ type: 'list', items: input.metrics.map((m) => `${m.label}: ${m.score == null ? 'not counted' : m.score}`) });
  }
  if (input.coachNotes.length) {
    blocks.push({ type: 'heading', text: 'Coach note' });
    blocks.push({ type: 'list', items: input.coachNotes });
  }
  return { kind: 'analysis', title: 'Analysis report', name, date, filename: `shiftup-analysis-${fileSafe(name)}.pdf`, blocks };
}

export function stillsForReport(
  json: unknown,
  files: Partial<Record<StillKey, Uint8Array | null>>,
  opts: { oneFix?: string | null; highlight?: string | null } = {},
): { saved: boolean; items: ReportStill[] } {
  const saved = stillsOf(json);
  if (!saved) return { saved: false, items: [] };
  const items: ReportStill[] = [];
  for (const key of STILL_KEYS) {
    if (!saved[key]) continue;
    items.push({
      label: phaseLabel(key, saved.contactKind),
      jpeg: files[key] ?? null,
      caption: stillCaption(key, opts.oneFix ?? null, saved.contactKind),
      lookFor: lookForLine(opts.oneFix ?? null, opts.highlight ?? null),
    });
  }
  return items.length ? { saved: true, items } : { saved: false, items: [] };
}

export function keyStillOf(json: unknown, files: Partial<Record<StillKey, Uint8Array | null>>, mode?: string | null): ReportStill {
  const saved = stillsOf(json);
  const key = keyPhaseFor(mode ?? (json && typeof json === 'object' ? (json as { mode?: string }).mode : null));
  return { label: phaseLabel(key, saved?.contactKind), jpeg: files[key] ?? files.contact ?? files.release ?? null };
}

export type ProgressClip = SavedAnalysis & { speedKph?: number | null; bestStill?: ReportStill | null; latestStill?: ReportStill | null };

export function progressReport(input: { playerName: string; clips: ProgressClip[]; empty?: string; bestStill?: ReportStill | null; latestStill?: ReportStill | null }): ReportDoc {
  const name = plainReportText(input.playerName, 'Player');
  const date = dayLabel(input.clips[0]?.createdAt ?? new Date().toISOString());
  if (!input.clips.length) {
    return {
      kind: 'progress', title: 'Player progress', name, date,
      filename: `shiftup-progress-${fileSafe(name)}.pdf`,
      blocks: [{ type: 'empty', text: input.empty ?? 'No technique clips are saved yet.' }],
    };
  }
  const groups = progressByKind(input.clips);
  const blocks: ReportDoc['blocks'] = [];
  for (const g of groups) {
    blocks.push({ type: 'heading', text: g.kind });
    blocks.push({ type: 'stat', label: 'Latest mark', value: String(g.overall), note: g.when ? dayLabel(g.when) : undefined });
    if (g.comparison) {
      const change = g.comparison.overallNow - g.comparison.overallBefore;
      blocks.push({ type: 'para', text: change === 0 ? 'Level with the clip before.' : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)} on the clip before.` });
      blocks.push({ type: 'para', text: g.comparison.headline });
    } else {
      blocks.push({ type: 'para', text: 'Only one clip of this kind so far.' });
    }
    if (g.sessions < 3) blocks.push({ type: 'para', text: `This kind has ${g.sessions} ${g.sessions === 1 ? 'clip' : 'clips'}. A trend needs at least three.` });
    else if (g.trend) {
      blocks.push({ type: 'para', text: g.trend.text });
      blocks.push({ type: 'bars', items: g.trend.marks.map((m, i) => ({ label: `Clip ${i + 1}`, value: m })) });
    }
  }
  blocks.push({ type: 'heading', text: 'Best and latest key-phase stills' });
  const best = input.bestStill ?? null;
  const latest = input.latestStill ?? null;
  if (!best?.jpeg && !latest?.jpeg) blocks.push({ type: 'empty', text: STILLS_MISSING });
  else {
    blocks.push({
      type: 'stills',
      items: [
        ...(best ? [{ ...best, label: `Best. ${best.label}` }] : []),
        ...(latest ? [{ ...latest, label: `Latest. ${latest.label}` }] : []),
      ],
      empty: STILLS_MISSING,
    });
  }
  const speeds = input.clips.filter((c) => typeof c.speedKph === 'number' && (c.speedKph as number) > 0);
  if (speeds.length) {
    blocks.push({ type: 'heading', text: 'Release speed' });
    blocks.push({ type: 'bars', items: [...speeds].reverse().map((c) => ({ label: dayLabel(c.createdAt), value: Math.round(c.speedKph as number) })) });
  }
  return { kind: 'progress', title: 'Player progress', name, date, filename: `shiftup-progress-${fileSafe(name)}.pdf`, blocks };
}

const LINE: Record<string, string> = { wide_off: 'Wide off', off: 'Off', middle: 'Middle', leg: 'Leg', down_leg: 'Down leg' };
const LENGTH: Record<string, string> = { yorker: 'Yorker', full: 'Full', good: 'Good', short: 'Short' };
const reading = (v: string | number | null | undefined) => (v === null || v === undefined || v === '' ? 'Not yet' : String(v));

export function netLabReport(input: { playerName: string; session: NetLabSession | null }): ReportDoc {
  const name = plainReportText(input.playerName, 'Player');
  if (!input.session) {
    return {
      kind: 'net-lab', title: 'Net Lab session', name, date: dayLabel(new Date().toISOString()),
      filename: `shiftup-net-lab-${fileSafe(name)}.pdf`,
      blocks: [{ type: 'empty', text: 'This Net Lab session was not found.' }],
    };
  }
  const s = input.session;
  const speeds = s.balls.map((b) => b.ballSpeedKph).filter((v): v is number => typeof v === 'number');
  const avg = speeds.length ? Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length) : null;
  const fastest = speeds.length ? Math.max(...speeds) : null;
  const lineCounts = new Map<string, number>();
  const lengthCounts = new Map<string, number>();
  for (const b of s.balls) {
    if (b.line) lineCounts.set(b.line, (lineCounts.get(b.line) ?? 0) + 1);
    if (b.length) lengthCounts.set(b.length, (lengthCounts.get(b.length) ?? 0) + 1);
  }
  const blocks: ReportDoc['blocks'] = [
    { type: 'para', text: `${s.overs} · ${s.handedness} · ${s.cameraEnd === 'bowler' ? 'Behind bowler' : 'Behind batter'}` },
    { type: 'stat', label: 'Runs', value: String(s.score.runs), note: `${s.score.wickets} wickets, ${s.score.overs} overs` },
    { type: 'para', text: `Average release speed: ${avg == null ? 'Not yet' : `${avg} km/h`}. Fastest release speed: ${fastest == null ? 'Not yet' : `${fastest} km/h`}.` },
    { type: 'heading', text: 'Deliveries' },
  ];
  if (!s.balls.length) blocks.push({ type: 'empty', text: 'No deliveries are saved in this session yet.' });
  else {
    blocks.push({
      type: 'table',
      headers: ['Ball', 'Release', 'Shot', 'Line', 'Length', 'Runs'],
      rows: s.balls.map((b: NetLabBall) => [
        b.label,
        reading(b.ballSpeedKph == null ? null : `${b.ballSpeedKph}`),
        reading(b.shotSpeedKph == null ? null : `${b.shotSpeedKph}`),
        reading(b.line ? LINE[b.line] ?? b.line : null),
        reading(b.length ? LENGTH[b.length] ?? b.length : null),
        b.wicket ? 'Wicket' : String(b.scoredRuns),
      ]),
    });
    blocks.push({ type: 'heading', text: 'Line' });
    blocks.push({ type: 'list', items: Object.keys(LINE).map((k) => `${LINE[k]}: ${lineCounts.get(k) ?? 0}`) });
    blocks.push({ type: 'heading', text: 'Length' });
    blocks.push({ type: 'list', items: Object.keys(LENGTH).map((k) => `${LENGTH[k]}: ${lengthCounts.get(k) ?? 0}`) });
  }
  return { kind: 'net-lab', title: 'Net Lab session', name, date: dayLabel(s.startedAt), filename: `shiftup-net-lab-${fileSafe(name)}.pdf`, blocks };
}

export type SquadRow = { name: string; junior: boolean; sessions: number; mark: number | null; trend: string | null; oneFix: string | null; blocked: boolean };

export function squadReport(input: { coachName: string; rows: SquadRow[] }): ReportDoc {
  const name = plainReportText(input.coachName, 'Coach');
  const date = dayLabel(new Date().toISOString());
  if (!input.rows.length) {
    return {
      kind: 'squad', title: 'Squad report', name, date,
      filename: `shiftup-squad-${fileSafe(name)}.pdf`,
      blocks: [{ type: 'empty', text: 'No students yet.' }],
    };
  }
  const visible = input.rows.filter((r) => !r.blocked);
  const improving = visible.filter((r) => r.trend === 'improving').length;
  const slipping = visible.filter((r) => r.trend === 'slipping').length;
  const steady = visible.filter((r) => r.trend === 'steady' || r.trend === 'mixed').length;
  return {
    kind: 'squad', title: 'Squad report', name, date,
    filename: `shiftup-squad-${fileSafe(name)}.pdf`,
    blocks: [
      { type: 'table', headers: ['Student', 'Sessions', 'Mark', 'Trend', 'One fix'], rows: input.rows.map((r) => [
        r.junior ? `${r.name} U18` : r.name,
        String(r.sessions),
        r.blocked ? 'Hidden' : r.mark == null ? 'Not yet' : String(r.mark),
        r.blocked ? 'DBS needed' : r.trend ?? 'Not yet',
        r.blocked ? 'Waiting for DBS' : plainReportText(r.oneFix, 'None written'),
      ]) },
      { type: 'heading', text: 'Squad summary' },
      { type: 'para', text: `${improving} improving, ${steady} steady, ${slipping} slipping.` },
      { type: 'para', text: 'Wellness is never shown for under-18s.' },
    ],
  };
}

export function parentReport(input: {
  childFirstName: string;
  clips: ProgressClip[];
  latestFix: string | null;
}): ReportDoc {
  const name = plainReportText(input.childFirstName, 'Junior');
  const date = dayLabel(input.clips[0]?.createdAt ?? new Date().toISOString());
  if (!input.clips.length) {
    return {
      kind: 'parent', title: 'Parent summary', name, date,
      filename: `shiftup-parent-${fileSafe(name)}.pdf`,
      blocks: [{ type: 'empty', text: 'No clips yet. Marks appear after the first analysed clip.' }],
    };
  }
  const latest = input.clips[0];
  const groups = progressByKind(input.clips);
  const blocks: ReportDoc['blocks'] = [
    { type: 'stat', label: 'Latest technique mark', value: String(Math.round(latest.overall)) },
    { type: 'para', text: `${input.clips.length} ${input.clips.length === 1 ? 'clip' : 'clips'} analysed.` },
    { type: 'heading', text: 'Trend by kind' },
  ];
  for (const g of groups) {
    if (g.sessions < 3) blocks.push({ type: 'para', text: `${g.kind}: ${g.sessions} ${g.sessions === 1 ? 'clip' : 'clips'}. A trend needs at least three.` });
    else blocks.push({ type: 'para', text: `${g.kind}: ${g.trend?.text ?? 'Holding steady.'}` });
  }
  blocks.push({ type: 'heading', text: 'Latest one fix' });
  blocks.push({ type: 'para', text: input.latestFix ?? oneFixOf({ result_json: latest }) ?? 'No fix was saved for the latest clip.' });
  blocks.push({ type: 'heading', text: 'Recent sessions' });
  blocks.push({ type: 'list', items: input.clips.slice(0, 8).map((c) => `${dayLabel(c.createdAt)}: ${describeKind(c)}, mark ${Math.round(c.overall)}`) });
  return { kind: 'parent', title: 'Parent summary', name, date, filename: `shiftup-parent-${fileSafe(name)}.pdf`, blocks };
}

export type { SavedStills };
