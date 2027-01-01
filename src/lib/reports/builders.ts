// Pure builders for the downloadable reports. They take already-loaded, already-authorised data.

import { describeKind, progressByKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { oneFixOf } from '@/lib/coach/simple-read';
import type { NetLabBall, NetLabSession } from '@/lib/net-lab/model';
import type { ReportDoc, ReportStill } from './model';
import { drillAction, endSentence, focusClause, gameOutcome, joinFocusTail, joinSentences, readingText, scoreText, statusOf, targetText, whatThisMeans } from './meaning';
import { lookForLine, stillCaption } from './still-copy';
import { STILL_KEYS, STILLS_MISSING, keyPhaseFor, phaseLabel, stillsOf, type SavedStills, type StillKey } from './stills';
import { dayLabel, fileSafe, plainReportText } from './text';

export type AnalysisMetric = { key?: string; label: string; score: number | null; excused?: boolean; value?: number | null; unit?: string | null; ideal?: [number, number] | null; readFrom?: string; confidence?: string | null };

export type AnalysisReportInput = {
  playerName: string;
  createdAt: string;
  mode: string | null;
  view: string | null;
  shot: string | null;
  overall: number | null;
  speedKph: number | null;
  oneFix: string | null;
  previousFix?: string | null;
  ownAverage?: number | null;
  metrics: AnalysisMetric[];
  coachNotes: string[];
  stills: ReportStill[];
  stillsSaved: boolean;
  clipId?: string | null;
};

export function measureOnStill(label: string, metrics: AnalysisMetric[]): string | undefined {
  const pick = (key: string) => metrics.find((m) => m.key === key && m.value != null && !m.excused);
  const show = (m: AnalysisMetric | undefined) => (m && m.value != null ? readingText(m.value, m.unit, m.key) : undefined);
  if (/stance/i.test(label)) return show(pick('headLevel'));
  if (/bat-lift|bat lift|lift/i.test(label)) return show(pick('batSwingPlane'));
  if (/contact|ball on bat|release/i.test(label)) return show(pick('batSwingPlane')) ?? show(pick('headStability'));
  return undefined;
}

export function analysisReport(input: AnalysisReportInput): ReportDoc {
  const name = plainReportText(input.playerName, 'Player');
  const date = dayLabel(input.createdAt);
  const kind = [input.mode === 'bowling' ? 'Bowling' : input.mode === 'batting' ? 'Batting' : 'Technique', input.shot, input.view === 'front' ? 'front-on' : input.view ? 'side-on' : null].filter(Boolean).join(', ');
  const mark = input.overall == null ? null : Math.round(input.overall);
  const avg = input.ownAverage == null ? null : Math.round(input.ownAverage);
  const verdict = mark == null
    ? `${name}, this ball could not be marked from the clip.`
    : `${name}, this ball is marked ${mark}. ${whatThisMeans(mark, avg)}`;
  const blocks: ReportDoc['blocks'] = [
    { type: 'verdict', text: verdict },
    { type: 'para', text: `${kind || 'Technique'}. Filmed ${date}.${input.clipId ? ` Clip ${input.clipId}.` : ''}` },
    { type: 'stat', label: 'Mark', value: mark == null ? 'n/c' : String(mark), note: avg == null ? 'Compared with the on-target band only. No earlier Mark is saved.' : `Compared with your own average of ${avg}.` },
    { type: 'scale', mark, average: avg, note: avg == null ? 'No earlier Mark is saved, so only this ball and the on-target band are shown.' : 'This ball against your own average. The shaded band is on target, 85 and above.' },
  ];
  if (typeof input.speedKph === 'number' && Number.isFinite(input.speedKph) && input.speedKph > 0) {
    blocks.push({ type: 'stat', label: 'Release speed', value: `${Math.round(input.speedKph)} km/h`, note: 'Estimated instantaneous speed at release, not radar-validated.' });
  }
  blocks.push({ type: 'heading', text: 'Phase stills' });
  if (!input.stillsSaved) blocks.push({ type: 'empty', text: STILLS_MISSING });
  else {
    const items = input.stills.length ? input.stills : [];
    if (!items.length) blocks.push({ type: 'empty', text: 'This phase could not be found in the clip.' });
    else blocks.push({ type: 'stills', items: items.map((still) => ({ ...still, measure: still.measure ?? measureOnStill(still.label, input.metrics) })), empty: STILLS_MISSING, compact: true });
  }
  blocks.push({ type: 'heading', text: 'One Fix' });
  blocks.push({ type: 'para', text: input.oneFix ?? 'No fix was saved for this clip.' });
  const counted = input.metrics.filter((m) => m.score != null && !m.excused);
  const named = input.oneFix ? counted.find((m) => input.oneFix!.toLowerCase().includes(m.label.toLowerCase()) || (m.key === 'headStability' && /head still/i.test(input.oneFix!))) : undefined;
  const weak = named ?? [...counted].sort((a, b) => (a.score ?? 0) - (b.score ?? 0))[0];
  if (weak) {
    blocks.push({ type: 'para', text: gameOutcome(weak.key ?? '', weak.label) });
    const reading = weak.value == null ? `score ${scoreText(weak.score, weak.excused)}` : `${readingText(weak.value, weak.unit, weak.key)}, score ${scoreText(weak.score, weak.excused)}`;
    blocks.push({ type: 'para', text: `This ball: ${reading}. ${targetText(weak.ideal, weak.unit, weak.key)}` });
  }
  const previousFix = focusClause(input.previousFix);
  if (!previousFix) blocks.push({ type: 'para', text: 'No focus was set before this ball.' });
  else if (input.oneFix && previousFix === focusClause(input.oneFix)) blocks.push({ type: 'para', text: joinSentences(`The focus set on the ball before was the same: ${previousFix}`, 'It has not moved on yet') });
  else blocks.push({ type: 'para', text: endSentence(`The focus set on the ball before: ${previousFix}`) });
  blocks.push({ type: 'heading', text: 'Measures' });
  if (!input.metrics.length) blocks.push({ type: 'empty', text: 'No measures were saved for this ball.' });
  else {
    blocks.push({
      type: 'table',
      headers: ['Measure', 'Score', 'Status', 'What this means'],
      rows: input.metrics.map((m) => [
        m.label,
        scoreText(m.score, m.excused),
        statusOf(m.score, m.excused, m.confidence),
        m.excused || m.score == null ? 'Could not be read reliably on this ball' : `${gameOutcome(m.key ?? '', m.label)}${m.value != null ? ` Reading ${readingText(m.value, m.unit, m.key)}.` : ''}${m.ideal ? ` ${targetText(m.ideal, m.unit, m.key)}` : ''}${m.readFrom ? ` Read from: ${m.readFrom}.` : ''}`,
      ]),
    });
  }
  const contact = input.stills.find((s) => /contact|release|ball on bat/i.test(s.label));
  blocks.push({ type: 'heading', text: 'What good looks like' });
  if (contact?.jpeg) blocks.push({ type: 'stills', items: [{ ...contact, measure: contact.measure ?? measureOnStill(contact.label, input.metrics) }], empty: STILLS_MISSING });
  else blocks.push({ type: 'empty', text: STILLS_MISSING });
  blocks.push({ type: 'heading', text: 'Drill and reps' });
  blocks.push({ type: 'para', text: input.oneFix ? 'Do the One Fix slowly five times. Film the same shot again and look only at this one point.' : 'No One Fix was saved for this clip. Film three balls of the same kind and check the one focus.' });
  if (input.oneFix) blocks.push({ type: 'para', text: 'How to check it worked: the next counted reading for this point should sit closer to the target, against your own earlier balls.' });
  if (input.metrics.some((m) => m.excused || m.score == null)) {
    blocks.push({ type: 'para', text: 'Some measures were not counted. Film side-on or front-on with the whole body in frame, in good light.' });
  }
  if (input.coachNotes.length) {
    blocks.push({ type: 'heading', text: 'Coach note' });
    blocks.push({ type: 'list', items: input.coachNotes });
  }
  blocks.push({ type: 'heading', text: 'One action' });
  blocks.push({ type: 'para', text: drillAction(input.oneFix, null) });
  if (input.oneFix) blocks.push({ type: 'para', text: "How you'll know it worked: the next counted reading for this point sits closer to the target than this ball." });
  return { kind: 'analysis', title: 'Analysis report', name, date, filename: `shiftup-analysis-${fileSafe(name)}.pdf`, blocks };
}

export function faultPhase(metricKey: string | null | undefined, mode?: string | null): StillKey {
  if (mode === 'bowling') {
    if (metricKey && /frontFoot|frontKnee/i.test(metricKey)) return 'frontfoot';
    if (metricKey && /back/i.test(metricKey)) return 'backfoot';
    return 'release';
  }
  if (metricKey === 'headLevel' || /stance|kneeFlex/i.test(metricKey ?? '')) return 'stance';
  if (metricKey && /backElbow|wrist|lift/i.test(metricKey)) return 'lift';
  return 'contact';
}

export function stillsForReport(
  json: unknown,
  files: Partial<Record<StillKey, Uint8Array | null>>,
  opts: { oneFix?: string | null; highlight?: string | null; metricKey?: string | null; mode?: string | null } = {},
): { saved: boolean; items: ReportStill[] } {
  const saved = stillsOf(json);
  if (!saved) return { saved: false, items: [] };
  const markOn = faultPhase(opts.metricKey, opts.mode);
  const items: ReportStill[] = [];
  for (const key of STILL_KEYS) {
    if (!saved[key]) continue;
    const faultHere = key === markOn;
    items.push({
      label: phaseLabel(key, saved.contactKind),
      jpeg: files[key] ?? null,
      caption: stillCaption(key, faultHere ? (opts.oneFix ?? null) : null, saved.contactKind),
      lookFor: faultHere ? lookForLine(opts.oneFix ?? null, opts.highlight ?? null) : undefined,
      time: typeof saved.times?.[key] === 'number' ? `${saved.times[key]!.toFixed(2)} s` : undefined,
    });
  }
  return items.length ? { saved: true, items } : { saved: false, items: [] };
}

export function keyStillOf(json: unknown, files: Partial<Record<StillKey, Uint8Array | null>>, mode?: string | null): ReportStill {
  const saved = stillsOf(json);
  const key = keyPhaseFor(mode ?? (json && typeof json === 'object' ? (json as { mode?: string }).mode : null));
  return { label: phaseLabel(key, saved?.contactKind), jpeg: files[key] ?? files.contact ?? files.release ?? null };
}

export type ProgressClip = SavedAnalysis & {
  id?: string;
  createdAt: string;
  sessionId?: string | null;
  oneFix?: string | null;
  speedKph?: number | null;
  result_json?: unknown;
  bestStill?: ReportStill | null;
  latestStill?: ReportStill | null;
};

function rolling(marks: number[], window = 3): Array<number | null> {
  return marks.map((_, i) => {
    const slice = marks.slice(Math.max(0, i - window + 1), i + 1);
    return slice.length ? slice.reduce((a, b) => a + b, 0) / slice.length : null;
  });
}

function sessionKey(c: ProgressClip): string {
  return c.sessionId || c.createdAt.slice(0, 10);
}

export function progressReport(input: { playerName: string; clips: ProgressClip[]; empty?: string; bestStill?: ReportStill | null; latestStill?: ReportStill | null; contactStills?: ReportStill[] }): ReportDoc {
  const name = plainReportText(input.playerName, 'Player');
  const newestFirst = [...input.clips].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const date = dayLabel(newestFirst[0]?.createdAt ?? new Date().toISOString());
  if (!newestFirst.length) {
    return {
      kind: 'progress', title: 'Player progress', name, date,
      filename: `shiftup-progress-${fileSafe(name)}.pdf`,
      blocks: [
        { type: 'verdict', text: `${name}, there are no technique clips to compare yet.` },
        { type: 'stat', label: 'Latest Mark', value: 'n/c', note: 'No analysed clip yet.' },
        { type: 'empty', text: input.empty ?? 'No technique clips are saved yet.' },
        { type: 'heading', text: 'One action' },
        { type: 'para', text: 'Next session: film three balls of the same kind and check the one focus.' },
      ],
    };
  }
  const oldest = [...newestFirst].reverse();
  const marks = oldest.map((c) => Math.round(c.overall));
  const best = Math.max(...marks);
  const latest = marks[marks.length - 1];
  const avg = marks.reduce((a, b) => a + b, 0) / marks.length;
  const verdict = latest >= avg
    ? `${name}, your latest Mark is ${latest}. You are at or above your own average of ${Math.round(avg)}.`
    : `${name}, your latest Mark is ${latest}. That is below your own average of ${Math.round(avg)}.`;
  const blocks: ReportDoc['blocks'] = [
    { type: 'verdict', text: verdict },
    { type: 'stat', label: 'Latest Mark', value: String(latest), note: `Own average ${Math.round(avg)}.` },
    { type: 'heading', text: 'Mark over time' },
    { type: 'worm', marks, rolling: rolling(marks), bestIndex: marks.indexOf(best), latestIndex: marks.length - 1, note: whatThisMeans(latest, avg) },
    { type: 'heading', text: 'Skill trends' },
  ];
  const keys = [...new Set(oldest.flatMap((c) => c.metrics.map((m) => m.key)))];
  const series = keys.map((key) => ({
    label: oldest.flatMap((c) => c.metrics).find((m) => m.key === key)?.label ?? key,
    scores: oldest.map((c) => {
      const m = c.metrics.find((x) => x.key === key);
      return !m || m.excused ? null : Math.round(m.score);
    }),
  }));
  if (series.every((s) => s.scores.every((v) => v == null))) blocks.push({ type: 'empty', text: 'Not counted on any ball at this distance' });
  else blocks.push({ type: 'skills', series });
  blocks.push({ type: 'heading', text: 'Session scorecard' });
  const groups = new Map<string, ProgressClip[]>();
  for (const c of oldest) {
    const k = sessionKey(c);
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }
  const sessionRows = [...groups.entries()].map(([, clips]) => {
    const sessionMark = clips.reduce((a, c) => a + c.overall, 0) / clips.length;
    const spread = Math.max(...clips.map((c) => c.overall)) - Math.min(...clips.map((c) => c.overall));
    return [dayLabel(clips[0].createdAt), sessionMark.toFixed(1), String(Math.round(spread)), String(clips.length)];
  });
  if (sessionRows.length === 1) sessionRows.unshift(['Previous session', 'No earlier session saved.', 'n/c', '0']);
  blocks.push({ type: 'table', headers: ['Session', 'Mark', 'Spread', 'Balls'], rows: sessionRows });
  if (keys.length) {
    blocks.push({
      type: 'table',
      headers: ['Session', ...keys.map((key) => oldest.flatMap((c) => c.metrics).find((m) => m.key === key)?.label ?? key)],
      rows: [...groups.entries()].map(([, clips]) => [
        dayLabel(clips[0].createdAt),
        ...keys.map((key) => {
          const scores = clips.map((c) => c.metrics.find((m) => m.key === key && !m.excused)?.score).filter((v): v is number => typeof v === 'number');
          return scores.length ? String(Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)) : 'n/c';
        }),
      ]),
    });
  }
  blocks.push({ type: 'heading', text: 'Focus history' });
  const fixes = oldest.map((c) => c.oneFix).filter((f): f is string => !!f);
  if (!fixes.length) blocks.push({ type: 'para', text: 'No focus was set before this session.' });
  else {
    blocks.push({
      type: 'table',
      headers: ['When', 'Focus', 'Readings', 'Stuck'],
      rows: oldest.filter((c) => c.oneFix).map((c, i) => {
        const counted = c.metrics.filter((m) => !m.excused).map((m) => Math.round(m.score));
        const named = c.metrics.find((m) => !m.excused && ((c.oneFix ?? '').toLowerCase().includes(m.label.toLowerCase()) || (m.key === 'headStability' && /head still/i.test(c.oneFix ?? ''))));
        const focusScore = named?.score ?? counted[0] ?? null;
        const stuck = focusScore != null && focusScore >= 85 ? 'Yes' : 'Not yet';
        return [`${dayLabel(c.createdAt)}, ball ${i + 1}`, c.oneFix as string, focusScore == null ? 'n/c' : String(Math.round(focusScore)), stuck];
      }),
    });
  }
  blocks.push({ type: 'heading', text: 'Milestones' });
  blocks.push({ type: 'para', text: `Personal best: ${best}.` });
  const skillBest = series.filter((s) => s.scores.some((v) => v != null)).sort((a, b) => {
    const aa = a.scores.filter((v): v is number => v != null);
    const bb = b.scores.filter((v): v is number => v != null);
    const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
    return spread(aa) - spread(bb);
  })[0];
  blocks.push({ type: 'para', text: skillBest ? `Most consistent skill: ${skillBest.label}.` : 'Most consistent skill: not counted yet.' });
  const mastered = series.filter((s) => s.scores.filter((v) => v != null).slice(-3).every((v) => (v ?? 0) >= 85) && s.scores.filter((v) => v != null).length >= 3);
  blocks.push({ type: 'para', text: mastered.length ? `Fixes mastered: ${mastered.map((s) => s.label).join(', ')}.` : 'Fixes mastered: none yet.' });
  blocks.push({ type: 'heading', text: 'Best and latest at contact' });
  const bestClip = [...oldest].sort((a, b) => b.overall - a.overall)[0];
  const latestClip = newestFirst[0];
  const bestStill = input.bestStill ? { ...input.bestStill, measure: input.bestStill.measure ?? measureOnStill(input.bestStill.label, bestClip?.metrics ?? []) } : null;
  const latestStill = input.latestStill ? { ...input.latestStill, measure: input.latestStill.measure ?? measureOnStill(input.latestStill.label, latestClip?.metrics ?? []) } : null;
  if (bestStill?.jpeg && latestStill?.jpeg) {
    blocks.push({ type: 'pair', left: { ...bestStill, label: `Best. ${bestStill.label}` }, right: { ...latestStill, label: `Latest. ${latestStill.label}` }, caption: 'Best is the highest Mark. Latest is the most recent clip.', empty: STILLS_MISSING, maxH: 156 });
  } else if (!bestStill?.jpeg && !latestStill?.jpeg) blocks.push({ type: 'empty', text: STILLS_MISSING });
  else {
    blocks.push({
      type: 'stills',
      items: [
        ...(bestStill ? [{ ...bestStill, label: `Best. ${bestStill.label}` }] : []),
        ...(latestStill ? [{ ...latestStill, label: `Latest. ${latestStill.label}` }] : []),
      ],
      empty: STILLS_MISSING,
    });
  }
  blocks.push({ type: 'heading', text: 'Contact frames in filmed order' });
  const contactStills = (input.contactStills ?? []).filter((s) => s.jpeg).map((still, i) => {
    const clip = oldest.slice(-((input.contactStills ?? []).filter((s) => s.jpeg).length))[i];
    return { ...still, measure: still.measure ?? measureOnStill(still.label, clip?.metrics ?? []) };
  });
  if (!contactStills.length) blocks.push({ type: 'empty', text: STILLS_MISSING });
  else {
    blocks.push({ type: 'strip', items: contactStills, empty: STILLS_MISSING });
    if ((input.contactStills ?? []).length < oldest.length) blocks.push({ type: 'para', text: `Showing the latest ${contactStills.length} contact frames.` });
  }
  blocks.push({ type: 'heading', text: 'Next 4-week block' });
  const currentFix = newestFirst[0]?.oneFix ?? null;
  blocks.push({ type: 'para', text: currentFix ? joinSentences(`Work this One Fix for four weeks: ${focusClause(currentFix)}`, 'Film the same kind of ball each week and compare with your own earlier Marks') : 'No One Fix is saved yet. Film the same kind of ball each week and compare with your own earlier Marks.' });
  blocks.push({ type: 'para', text: 'Data note: only counted readings are drawn. A gap means the measure was not counted.' });
  blocks.push({ type: 'heading', text: 'One action' });
  blocks.push({ type: 'para', text: drillAction(currentFix, null) });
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
      blocks: [
        { type: 'verdict', text: `${name}, this Net Lab session was not found.` },
        { type: 'empty', text: 'This Net Lab session was not found.' },
        { type: 'heading', text: 'One action' },
        { type: 'para', text: 'Next session: open a saved Net Lab session and download the report from there.' },
      ],
    };
  }
  const s = input.session;
  const speeds = s.balls.map((b) => b.ballSpeedKph).filter((v): v is number => typeof v === 'number');
  const avg = speeds.length ? Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length) : null;
  const fastest = speeds.length ? Math.max(...speeds) : null;
  const slowest = speeds.length ? Math.min(...speeds) : null;
  const lineCounts = new Map<string, number>();
  const lengthCounts = new Map<string, number>();
  for (const b of s.balls) {
    if (b.line) lineCounts.set(b.line, (lineCounts.get(b.line) ?? 0) + 1);
    if (b.length) lengthCounts.set(b.length, (lengthCounts.get(b.length) ?? 0) + 1);
  }
  const blocks: ReportDoc['blocks'] = [
    { type: 'verdict', text: speeds.length ? `${name}, the ball was tracked in this session. Fastest estimated release speed ${fastest} km/h.` : `${name}, no ball tracking was recorded, so no ball speed is shown.` },
    { type: 'para', text: `${s.overs} ${s.overs === '1' ? 'over' : 'overs'}. ${s.handedness === 'LHB' ? 'Left-hand batter' : 'Right-hand batter'}. Camera ${s.cameraEnd === 'bowler' ? 'behind the bowler' : 'behind the batter'}.` },
    { type: 'stat', label: 'Runs', value: String(s.score.runs), note: `${s.score.wickets} ${s.score.wickets === 1 ? 'wicket' : 'wickets'}, ${s.score.overs} overs` },
  ];
  if (!speeds.length) blocks.push({ type: 'empty', text: 'No ball tracking was recorded, so no ball speed is shown.' });
  else blocks.push({ type: 'para', text: `Average of estimated release speeds: ${avg} km/h. Range: ${slowest} to ${fastest} km/h. Each speed is the instantaneous speed at release, estimated from ball tracking, not radar-validated.` });
  blocks.push({ type: 'heading', text: 'Line and length' });
  if (!s.balls.length) blocks.push({ type: 'empty', text: 'No deliveries are saved in this session yet.' });
  else {
    blocks.push({
      type: 'pitch',
      balls: s.balls.map((b) => ({ label: b.label, line: b.line, length: b.length, wicket: b.wicket, runs: b.scoredRuns, pitch: b.pitch })),
      speeds,
      outcomes: [
        ...Object.keys(LENGTH).map((k) => {
          const group = s.balls.filter((b) => b.length === k);
          return { length: LENGTH[k], balls: String(group.length), runs: String(group.reduce((a, b) => a + b.scoredRuns, 0)), wickets: String(group.filter((b) => b.wicket).length) };
        }),
        ...(() => {
          const missing = s.balls.filter((b) => !b.length);
          return missing.length ? [{ length: 'Not recorded', balls: String(missing.length), runs: String(missing.reduce((a, b) => a + b.scoredRuns, 0)), wickets: String(missing.filter((b) => b.wicket).length) }] : [];
        })(),
      ],
    });
    const unplotted = s.balls.filter((b) => !b.line && !b.length && !b.pitch);
    if (unplotted.length) blocks.push({ type: 'para', text: `${unplotted.length} ${unplotted.length === 1 ? 'delivery has' : 'deliveries have'} no line or length saved, so ${unplotted.length === 1 ? 'it is' : 'they are'} not drawn on the map: ${unplotted.map((b) => b.label).join(', ')}.` });
    const trouble = s.balls.filter((b) => b.wicket || b.length === 'short' || b.length === 'full');
    blocks.push({ type: 'heading', text: 'Technique focus' });
    blocks.push({ type: 'para', text: trouble.length ? `Watch the balls that caused trouble: ${trouble.map((b) => b.label).join(', ')}.` : 'No delivery stood out as the one that caused trouble.' });
  }
  blocks.push({ type: 'heading', text: 'One action' });
  blocks.push({ type: 'para', text: 'Next session: face ten balls of the length that caused trouble, and play the same shot each time.' });
  return { kind: 'net-lab', title: 'Net Lab session', name, date: dayLabel(s.startedAt), filename: `shiftup-net-lab-${fileSafe(name)}.pdf`, blocks };
}

export type SquadRow = { name: string; junior: boolean; sessions: number; mark: number | null; trend: string | null; oneFix: string | null; blocked: boolean; change?: number | null; marks?: number[] };

export function squadReport(input: { coachName: string; rows: SquadRow[] }): ReportDoc {
  const name = plainReportText(input.coachName, 'Coach');
  const date = dayLabel(new Date().toISOString());
  if (!input.rows.length) {
    return {
      kind: 'squad', title: 'Squad report', name, date,
      filename: `shiftup-squad-${fileSafe(name)}.pdf`,
      blocks: [
        { type: 'verdict', text: `${name}, there are no students on this squad yet.` },
        { type: 'stat', label: 'Squad average', value: 'n/c', note: 'Planning line only, not a ranking.' },
        { type: 'empty', text: 'No students yet.' },
        { type: 'heading', text: 'One action' },
        { type: 'para', text: 'Next squad session: add the booked players, then film one analysed ball each.' },
      ],
    };
  }
  const visible = input.rows.filter((r) => !r.blocked);
  const marks = visible.map((r) => r.mark).filter((m): m is number => m != null);
  const squadAvg = marks.length ? marks.reduce((a, b) => a + b, 0) / marks.length : null;
  const focusCounts = new Map<string, number>();
  for (const r of visible) if (r.oneFix) focusCounts.set(r.oneFix, (focusCounts.get(r.oneFix) ?? 0) + 1);
  const shared = [...focusCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const improved = visible.filter((r) => r.trend === 'improving');
  const dropped = visible.filter((r) => r.trend === 'slipping');
  const sorted = [...visible].sort((a, b) => (b.change ?? 0) - (a.change ?? 0));
  return {
    kind: 'squad', title: 'Squad report', name, date,
    filename: `shiftup-squad-${fileSafe(name)}.pdf`,
    blocks: [
      { type: 'verdict', text: squadAvg == null ? `${name}, the squad has no analysed Marks yet.` : `${name}, the squad average Mark is ${Math.round(squadAvg)}. Plan the next session around the shared focus.` },
      { type: 'stat', label: 'Squad average', value: squadAvg == null ? 'n/c' : String(Math.round(squadAvg)), note: 'Planning line only, not a ranking.' },
      { type: 'heading', text: 'Squad focus' },
      { type: 'para', text: shared ? endSentence(`${focusClause(shared[0])} (${shared[1]} ${shared[1] === 1 ? 'player' : 'players'})`) : 'No shared One Fix is saved yet.' },
      { type: 'table', headers: ['Player', 'Sessions', 'Mark', 'Change', 'Focus'], sparks: input.rows.map((r) => r.marks ?? (r.mark != null && r.change != null ? [r.mark - r.change, r.mark] : [])), rows: input.rows.map((r) => [
        r.junior ? `${r.name} U18` : r.name,
        String(r.sessions),
        r.blocked ? 'Hidden' : r.mark == null ? 'No clips analysed' : String(r.mark),
        r.sessions < 2 ? 'Not enough sessions to show change.' : r.change == null ? 'Not enough sessions to show change.' : (r.change > 0 ? `+${r.change}` : String(r.change)),
        r.blocked ? 'Waiting for DBS' : plainReportText(r.oneFix, 'None written'),
      ]) },
      { type: 'heading', text: 'Against the squad average' },
      { type: 'bars', items: sorted.filter((r) => r.mark != null).map((r) => ({ label: r.name, value: Math.round(r.mark as number) })), average: squadAvg == null ? null : Math.round(squadAvg), averageLabel: 'Squad average' },
      { type: 'para', text: squadAvg == null ? 'No squad average yet.' : `Squad average: ${Math.round(squadAvg)}. Each bar is that player's own Mark. The squad average is only a planning line, not a ranking.` },
      { type: 'heading', text: 'Who moved' },
      { type: 'para', text: improved.length ? `Improved: ${improved.map((r) => r.name).join(', ')}.` : 'No player is marked as improving yet.' },
      { type: 'para', text: dropped.length ? `Dropped: ${dropped.map((r) => r.name).join(', ')}.` : 'No player is marked as dropping yet.' },
      { type: 'heading', text: 'Suggested groups' },
      { type: 'para', text: shared ? endSentence(`One group works on: ${focusClause(shared[0])}`) : 'Group by the One Fix once clips are analysed.' },
      { type: 'para', text: 'Coaches do not see junior check-ins or mood. A verified parent or guardian can download a Wellness summary. Routine, recovery and bowling limits sit with the parent. Junior stills stay inside the club.' },
      { type: 'heading', text: 'One action' },
      { type: 'para', text: shared ? joinFocusTail('Next squad session: 15 minutes on', shared[0], 'then film one ball each') : 'Next squad session: film one analysed ball for each player.' },
    ],
  };
}

export function parentReport(input: {
  childFirstName: string;
  clips: ProgressClip[];
  latestFix: string | null;
  coachNote?: string | null;
}): ReportDoc {
  const name = plainReportText(input.childFirstName, 'Junior');
  const date = dayLabel([...input.clips].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.createdAt ?? new Date().toISOString());
  if (!input.clips.length) {
    return {
      kind: 'parent', title: 'Parent summary', name, date,
      filename: `shiftup-parent-${fileSafe(name)}.pdf`,
      blocks: [
        { type: 'verdict', text: `${name} has no analysed clips yet.` },
        { type: 'stat', label: 'Latest Mark', value: 'n/c', note: 'No analysed clip yet.' },
        { type: 'empty', text: 'No clips yet. Marks appear after the first analysed clip.' },
        { type: 'para', text: 'This summary is for the verified parent or guardian. It does not include Wellness check-ins. You can download a separate Wellness summary from My Routine. Notes are never printed.' },
        { type: 'heading', text: 'One action' },
        { type: 'para', text: 'This week: watch one session, and ask your child what the one focus felt like.' },
      ],
    };
  }
  const oldest = [...input.clips].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const sessionMarks: number[] = [];
  const seen = new Set<string>();
  for (const c of oldest) {
    const k = sessionKey(c);
    if (seen.has(k)) continue;
    seen.add(k);
    const group = oldest.filter((x) => sessionKey(x) === k);
    sessionMarks.push(Math.round(group.reduce((a, x) => a + x.overall, 0) / group.length));
  }
  const marks = sessionMarks;
  const latest = marks[marks.length - 1];
  const first = marks[0];
  const sessions = marks.length;
  const verdict = sessions < 2
    ? `${name} has started. This is the first session, so there is nothing to compare yet.`
    : latest >= first
      ? `${name} is improving. The latest Mark is ${latest}, up from ${first} at the start.`
      : `${name} is finding it harder just now. The latest Mark is ${latest}. Keep the sessions regular and the focus small.`;
  const blocks: ReportDoc['blocks'] = [
    { type: 'verdict', text: verdict },
    { type: 'stat', label: 'Latest Mark', value: String(latest), note: sessions < 2 ? 'First session.' : `Started at ${first}.` },
    { type: 'heading', text: 'Effort and attendance' },
    { type: 'para', text: `${sessions} ${sessions === 1 ? 'session' : 'sessions'}, ${input.clips.length} ${input.clips.length === 1 ? 'clip' : 'clips'} analysed.` },
    { type: 'heading', text: 'The one thing being worked on' },
    { type: 'para', text: input.latestFix ? endSentence(focusClause(input.latestFix)) : 'No focus was set before this session.' },
    { type: 'para', text: sessions < 2 ? 'This is the first session, so there is nothing to compare yet.' : latest >= first ? 'That focus is moving in the right direction.' : 'That focus has not stuck yet.' },
    { type: 'heading', text: 'Wins' },
    { type: 'list', items: sessions < 2
      ? ['The first session is on the record.', input.latestFix ? endSentence(`The one thing to practise is: ${focusClause(input.latestFix)}`) : 'No focus was set yet.']
      : [
        latest >= first ? `The latest Mark is ${latest}, up from ${first} at the start.` : `The latest Mark is ${latest}. The start was ${first}.`,
        latest >= first ? 'The one focus is moving in the right direction.' : 'The one focus has not stuck yet. Keep the sessions regular.',
        `${sessions} sessions and ${input.clips.length} clips are saved.`,
      ] },
    { type: 'heading', text: 'Progress' },
    { type: 'worm', marks, rolling: rolling(marks), bestIndex: marks.indexOf(Math.max(...marks)), latestIndex: marks.length - 1, note: 'This bar is only your child, compared with their own earlier sessions.' },
    { type: 'heading', text: 'At home' },
    { type: 'para', text: input.coachNote ?? 'No home suggestion was saved. Ask the coach after the next session if you want one.' },
    { type: 'heading', text: 'One action' },
    { type: 'para', text: 'This week: watch one session, and ask your child what the one focus felt like.' },
    { type: 'para', text: 'This summary is for the verified parent or guardian. It does not compare your child with other children. It does not include Wellness check-ins. You can download a separate Wellness summary from My Routine. Notes are never printed.' },
  ];
  return { kind: 'parent', title: 'Parent summary', name, date, filename: `shiftup-parent-${fileSafe(name)}.pdf`, blocks };
}

export type { SavedStills };
