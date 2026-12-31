// Wellness report: last 4 weeks of the player's own check-ins, compared only with their earlier weeks.
// Scales: 5 is always the best (great sleep, good mood, fresh legs, a calm head). Free-text notes are never printed.
// Confidence: fewer than 8 check-ins in the period means there is not enough to judge yet.

import { lastDays } from '@/lib/wellness/trend';
import { dayLabel, fileSafe, plainReportText } from './text';
import type { ReportDoc } from './model';

export const WELLNESS_WINDOW_DAYS = 28;
export const WELLNESS_MIN_CHECKINS = 8;
/** Low mood or high stress (score 1 or 2) on this many check-in days is treated as repeating. */
export const WELLNESS_SUPPORT_DAYS = 3;

export type WellnessCheckIn = {
  date: string;
  sleep: number;
  mood: number;
  soreness: number;
  stress: number;
};

export type WellnessRecoveryDay = { date: string; soreness: number | null };

export type WellnessReportInput = {
  playerName: string;
  today: string;
  junior: boolean;
  reader: 'player' | 'guardian';
  checkIns: WellnessCheckIn[];
  previousCheckIns: WellnessCheckIn[];
  recovery: WellnessRecoveryDay[];
  previousRecovery: WellnessRecoveryDay[];
  routineTicks: number;
  previousRoutineTicks: number;
  trainingDays: string[];
  previousTrainingDays: string[];
};

type Scale = 'sleep' | 'mood' | 'soreness' | 'stress';
const SCALES: Scale[] = ['sleep', 'mood', 'soreness', 'stress'];
const SCALE_LABEL: Record<Scale, string> = { sleep: 'Sleep', mood: 'Mood', soreness: 'Soreness', stress: 'Stress' };
const LOW_WORD: Record<Scale, string> = { sleep: 'Sleep', mood: 'Mood', soreness: 'Freshness', stress: 'Calm' };

const mean = (rows: WellnessCheckIn[], key: Scale): number | null =>
  rows.length ? Math.round((rows.reduce((n, r) => n + r[key], 0) / rows.length) * 10) / 10 : null;

const inDays = <T extends { date: string }>(rows: T[], days: Set<string>) => rows.filter((r) => days.has(r.date));

function weekSlices(today: string): string[][] {
  const days = lastDays(today, WELLNESS_WINDOW_DAYS);
  return [0, 1, 2, 3].map((w) => days.slice(w * 7, w * 7 + 7));
}

function weekAverage(rows: WellnessCheckIn[], week: string[], key: Scale): number | null {
  return mean(inDays(rows, new Set(week)), key);
}

function trainedMostWeek(weeks: string[][], trainingDays: string[]): number | null {
  const counts = weeks.map((week) => week.filter((d) => trainingDays.includes(d)).length);
  const max = Math.max(...counts);
  if (max <= 0) return null;
  return counts.lastIndexOf(max);
}

function dropOnBusyWeeks(rows: WellnessCheckIn[], weeks: string[][], trainingDays: string[], key: Scale): boolean {
  const busy = trainedMostWeek(weeks, trainingDays);
  if (busy == null) return false;
  const busyAvg = weekAverage(rows, weeks[busy], key);
  const others = weeks.flatMap((week, i) => (i === busy ? [] : [weekAverage(rows, week, key)])).filter((n): n is number => n != null);
  if (busyAvg == null || !others.length) return false;
  const otherAvg = others.reduce((a, b) => a + b, 0) / others.length;
  return busyAvg <= otherAvg - 0.4;
}

function lowestScale(rows: WellnessCheckIn[]): Scale {
  let best: Scale = 'sleep';
  for (const key of SCALES) {
    const a = mean(rows, key);
    const b = mean(rows, best);
    if (a != null && (b == null || a < b)) best = key;
  }
  return best;
}

function actionFor(scale: Scale, junior: boolean, reader: 'player' | 'guardian'): string {
  const who = reader === 'guardian' ? 'Ask them to ' : '';
  if (scale === 'sleep') return reader === 'guardian'
    ? 'Ask them to keep a regular bedtime on the nights before training this week.'
    : 'Keep a regular bedtime on the nights before training this week.';
  if (scale === 'mood') return reader === 'guardian'
    ? 'This week, ask how they are, and leave time after training with no cricket talk.'
    : 'This week, tell one trusted person how you have been, even in one sentence.';
  if (scale === 'soreness') return reader === 'guardian'
    ? 'This week, keep one lighter day after the hardest session.'
    : 'This week, keep one lighter day after your hardest session.';
  return junior && reader === 'guardian'
    ? 'This week, keep the evening before training quiet, with screens down earlier.'
    : 'This week, keep the evening before training quiet, with screens down earlier.';
}

function followed(previousAction: string, current: WellnessCheckIn[], previous: WellnessCheckIn[], currentTicks: number, previousTicks: number): string {
  if (!previous.length) return 'No earlier report to close.';
  const key: Scale = /sleep|bedtime/i.test(previousAction) ? 'sleep'
    : /how you have been|how they are|trusted person/i.test(previousAction) ? 'mood'
    : /lighter day|soreness|fresh/i.test(previousAction) ? 'soreness'
    : /quiet|screens/i.test(previousAction) ? 'stress'
    : 'sleep';
  const now = mean(current, key);
  const before = mean(previous, key);
  if (now != null && before != null && now >= before + 0.3) return `Last time the action was: ${previousAction} ${SCALE_LABEL[key]} is higher than in the weeks before, so it looks followed.`;
  if (currentTicks > previousTicks) return `Last time the action was: ${previousAction} More routine ticks were saved this time.`;
  if (now != null && before != null) return `Last time the action was: ${previousAction} ${SCALE_LABEL[key]} has not moved up yet.`;
  return `Last time the action was: ${previousAction} There is not enough later data to say if it was followed.`;
}

function supportLine(rows: WellnessCheckIn[], junior: boolean, reader: 'player' | 'guardian'): string | null {
  const lowMood = rows.filter((r) => r.mood <= 2).length;
  const highStress = rows.filter((r) => r.stress <= 2).length;
  if (lowMood < WELLNESS_SUPPORT_DAYS && highStress < WELLNESS_SUPPORT_DAYS) return null;
  if (reader === 'guardian') {
    return 'If they want to talk, Childline is on 0800 1111. The Support page in Wellness lists more people who will listen.';
  }
  if (junior) {
    return 'If you want to talk, Childline is on 0800 1111. The Support page in Wellness lists more people who will listen.';
  }
  return 'If you want to talk, Samaritans are on 116 123. The Support page in Wellness lists more people who will listen.';
}

function verdictOf(input: WellnessReportInput, rows: WellnessCheckIn[], weeks: string[][]): string {
  const name = plainReportText(input.playerName, input.reader === 'guardian' ? 'Junior' : 'Player');
  if (rows.length < WELLNESS_MIN_CHECKINS) {
    return `${name}, there isn't enough to judge yet. Check in on more days and a pattern can show.`;
  }
  const sleepDrop = dropOnBusyWeeks(rows, weeks, input.trainingDays, 'sleep');
  const soreDrop = dropOnBusyWeeks(rows, weeks, input.trainingDays, 'soreness');
  const overall = SCALES.map((k) => mean(rows, k) ?? 0).reduce((a, b) => a + b, 0) / 4;
  const earlier = input.previousCheckIns;
  const earlierAvg = earlier.length >= 4 ? SCALES.map((k) => mean(earlier, k) ?? 0).reduce((a, b) => a + b, 0) / 4 : null;
  const steady = overall >= 3.4;
  let line = steady ? 'Mostly steady.' : 'A harder few weeks.';
  if (sleepDrop) line += ' Sleep dropped in the weeks you trained most.';
  else if (soreDrop) line += ' Legs felt less fresh in the weeks you trained most.';
  else if (earlierAvg != null && overall >= earlierAvg + 0.3) line += ' The last 4 weeks look better than the 4 weeks before.';
  else if (earlierAvg != null && overall <= earlierAvg - 0.3) line += ' The last 4 weeks look harder than the 4 weeks before.';
  else line += ' Sleep, mood, soreness and stress stayed close to your own earlier weeks.';
  if (input.reader === 'guardian') line = line.replace('you trained most', 'they trained most').replace('your own earlier weeks', 'their own earlier weeks');
  return `${name}, ${line.charAt(0).toLowerCase()}${line.slice(1)}`;
}

function sorenessAgainstTraining(rows: WellnessCheckIn[], trainingDays: string[]): string {
  if (!trainingDays.length) return 'No training sessions were saved in these 4 weeks, so soreness is shown on its own.';
  const trained = rows.filter((r) => trainingDays.includes(r.date));
  const rest = rows.filter((r) => !trainingDays.includes(r.date));
  const t = mean(trained, 'soreness');
  const r = mean(rest, 'soreness');
  if (t == null) return `${trainingDays.length} training ${trainingDays.length === 1 ? 'day was' : 'days were'} saved. No check-in fell on those days.`;
  if (r == null) return `On training days, freshness averaged ${t} out of 5. There were no rest-day check-ins to set beside that.`;
  if (t <= r - 0.4) return `On training days, freshness averaged ${t} out of 5. On other check-in days it averaged ${r}. Legs felt less fresh after training.`;
  if (t >= r + 0.4) return `On training days, freshness averaged ${t} out of 5. On other check-in days it averaged ${r}.`;
  return `On training days, freshness averaged ${t} out of 5, much like other check-in days (${r}).`;
}

export function wellnessActionOf(input: WellnessReportInput): string {
  const days = new Set(lastDays(input.today, WELLNESS_WINDOW_DAYS));
  const rows = inDays(input.checkIns, days);
  if (rows.length < WELLNESS_MIN_CHECKINS) {
    return input.reader === 'guardian'
      ? 'This week: sit with them for the daily check-in on four days.'
      : 'This week: check in on four days, even if the day feels ordinary.';
  }
  return actionFor(lowestScale(rows), input.junior, input.reader);
}

export function wellnessReport(input: WellnessReportInput): ReportDoc {
  const name = plainReportText(input.playerName, input.reader === 'guardian' ? 'Junior' : 'Player');
  const days = lastDays(input.today, WELLNESS_WINDOW_DAYS);
  const daySet = new Set(days);
  const rows = inDays(input.checkIns, daySet).sort((a, b) => a.date.localeCompare(b.date));
  const weeks = weekSlices(input.today);
  const enough = rows.length >= WELLNESS_MIN_CHECKINS;
  const previousDays = new Set(lastDays(shiftDays(input.today, -WELLNESS_WINDOW_DAYS), WELLNESS_WINDOW_DAYS));
  const previous = inDays(input.previousCheckIns.length ? input.previousCheckIns : input.checkIns, previousDays);
  const previousAction = previous.length
    ? wellnessActionOf({ ...input, today: shiftDays(input.today, -WELLNESS_WINDOW_DAYS), checkIns: previous, previousCheckIns: [], trainingDays: input.previousTrainingDays, recovery: input.previousRecovery, routineTicks: input.previousRoutineTicks })
    : null;
  const action = wellnessActionOf(input);
  const blocks: ReportDoc['blocks'] = [
    { type: 'verdict', text: verdictOf(input, rows, weeks) },
    { type: 'stat', label: 'Check-in days', value: String(rows.length), note: enough ? 'Last 4 weeks. Compared only with your own earlier weeks.' : `Need ${WELLNESS_MIN_CHECKINS} check-ins before a verdict.` },
    { type: 'para', text: `Period: ${dayLabel(days[0])} to ${dayLabel(days[days.length - 1])}. 5 is the best score on every line: great sleep, good mood, fresh legs, a calm head.` },
  ];
  if (previousAction) blocks.push({ type: 'para', text: followed(previousAction, rows, previous, input.routineTicks, input.previousRoutineTicks) });
  else blocks.push({ type: 'para', text: 'No earlier 4-week report to close yet.' });

  blocks.push({ type: 'heading', text: 'Last 4 weeks' });
  if (!rows.length) {
    blocks.push({ type: 'empty', text: 'No check-ins in the last 4 weeks.' });
  } else {
    blocks.push({
      type: 'table',
      headers: ['Week', 'Sleep', 'Mood', 'Soreness', 'Stress', 'Check-ins'],
      rows: weeks.map((week, i) => [
        `Week ${i + 1}`,
        fmt(weekAverage(rows, week, 'sleep')),
        fmt(weekAverage(rows, week, 'mood')),
        fmt(weekAverage(rows, week, 'soreness')),
        fmt(weekAverage(rows, week, 'stress')),
        String(inDays(rows, new Set(week)).length),
      ]),
    });
    if (previous.length) {
      blocks.push({ type: 'para', text: SCALES.map((key) => `${SCALE_LABEL[key]} ${fmt(mean(rows, key))} now, ${fmt(mean(previous, key))} in the 4 weeks before`).join('. ') + '.' });
    }
  }

  blocks.push({ type: 'heading', text: 'What sits beside that' });
  blocks.push({ type: 'para', text: `${rows.length} check-in ${rows.length === 1 ? 'day' : 'days'}. ${input.routineTicks} routine ${input.routineTicks === 1 ? 'tick' : 'ticks'}. ${input.recovery.length} recovery ${input.recovery.length === 1 ? 'day' : 'days'}.` });
  blocks.push({ type: 'para', text: sorenessAgainstTraining(rows, input.trainingDays) });
  if (!enough) blocks.push({ type: 'para', text: `There isn't enough to judge yet. ${WELLNESS_MIN_CHECKINS} check-ins in 4 weeks is the line used here.` });

  const support = supportLine(rows, input.junior, input.reader);
  if (support) {
    blocks.push({ type: 'heading', text: 'Support' });
    blocks.push({ type: 'para', text: support });
  }

  blocks.push({ type: 'heading', text: 'One action' });
  blocks.push({ type: 'para', text: action });
  blocks.push({ type: 'para', text: input.reader === 'guardian'
    ? 'This report is for the verified parent or guardian. It does not compare this junior with anyone else. Notes are never printed.'
    : 'This report is for you. It does not compare you with anyone else. Notes are never printed.' });

  return {
    kind: 'wellness',
    title: 'Wellness report',
    name,
    date: dayLabel(input.today),
    filename: `shiftup-wellness-${fileSafe(name)}.pdf`,
    confidential: input.junior || input.reader === 'guardian',
    blocks,
  };
}

function fmt(n: number | null): string {
  return n == null ? 'n/c' : n.toFixed(1);
}

function shiftDays(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}
