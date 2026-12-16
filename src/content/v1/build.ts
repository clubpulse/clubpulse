// Turns content/academy-wellness-v1.md into the JSON the app reads (src/content/v1/academy.json and wellness.json).
// Run:  npm run content:build
// A test regenerates this in memory and compares it with the committed JSON, so the data cannot drift from the markdown.
//
// Player-facing strings have source tags such as (S7) removed (the sources are kept in `sources`) and UNVERIFIED
// notes removed. Those stay in the markdown and in content/NOTES-unverified.md for the team.

export const CONTENT_VERSION = 'v1';

export type Band = 'u11_u13' | 'u14_u17' | 'adult';
export type AnalysisKind = 'batting' | 'bowling' | 'throw' | 'catch' | 'ground_fielding';

export type Scenario = { q: string; a: string };
export type Lesson = {
  id: string;
  title: string;
  goal: string;
  why?: string;
  /** Foundation lessons are written. Club and Performance are titles and goals only until their content exists. */
  written: boolean;
  theory?: {
    howItWorks: string;
    whenToUse: string;
    law: { text: string; label: string | null; url: string | null };
    whatTheBestDo: string;
    illustrationBrief: string;
    deeper: Array<{ title: string; text: string }>;
    scenarios: Scenario[];
  };
  practical?: {
    points: string[];
    fault: string;
    fix: string;
    illustrationBrief: string;
    drill: { setup: string; reps: string; progression: string };
    bands: Record<Band, string>;
    film: { instruction: string; analysis: AnalysisKind; options: string[] };
    passedWhen: string;
  };
};
export type Track = { id: string; key: string; title: string; lessons: Lesson[] };
export type Level = { id: string; key: string; title: string; tracks: Track[] };
export type AcademyContent = { content_version: string; passMark: number; levels: Level[] };

const LEVEL_TITLES: Record<string, string> = { foundation: 'Foundation', club: 'Club', performance: 'Performance' };
const TRACK_TITLES: Record<string, string> = { batting: 'Batting', bowling: 'Bowling', fielding: 'Fielding', gamesense: 'Game sense' };

/** (S7), (S1, S2) and similar source tags */
const stripSources = (s: string) => s.replace(/\s*\(S\d+(?:,\s*S\d+)*\)/g, '').replace(/\s+([.,;:])/g, '$1');
/** Review markers (UNVERIFIED) are for the team. They are removed from player copy and the markdown keeps them. */
const stripReview = (s: string) =>
  s
    .replace(/\s*General fitness practice written for this draft: UNVERIFIED[^.]*\./, '')
    .replace(/\s*\(S\d+,\s*UNVERIFIED as current\)/g, '')
    .replace(/,\s*S\d+,\s*UNVERIFIED as current\)/g, ')')
    .replace(/\s*\(UNVERIFIED, coach review\)/g, '')
    .replace(/\(UNVERIFIED, /g, '(')
    .replace(/, UNVERIFIED for your league/g, ' for your league')
    .replace(/: UNVERIFIED for your league/g, ': it depends on your league');
const clean = (s: string) => stripSources(stripReview(s.trim()));

function field(lines: string[], label: string): string | undefined {
  const re = new RegExp(`^- \\*\\*${label}:\\*\\*\\s*(.*)$`);
  for (const l of lines) { const m = re.exec(l); if (m) return m[1].trim(); }
  return undefined;
}
function need(v: string | undefined, what: string): string {
  if (v === undefined) throw new Error(`content: missing ${what}`);
  return v;
}

function parseLaw(raw: string): Lesson['theory'] extends infer T ? NonNullable<T>['law'] : never {
  const link = /^\[([^\]]+)\]\(([^)]+)\)\s*(?:\(S\d+\))?\.?\s*(.*)$/.exec(raw);
  if (link) return { label: link[1], url: link[2], text: clean(link[3]) };
  return { label: null, url: null, text: clean(raw) };
}

function parseFilm(raw: string): Lesson['practical'] extends infer T ? NonNullable<T>['film'] : never {
  const m = /^Analysis > ([^.]+)\.\s*(.*)$/.exec(raw);
  if (!m) throw new Error(`content: bad film line ${raw}`);
  const path = m[1];
  const options: string[] = [];
  let analysis: AnalysisKind;
  if (/^Batting/.test(path)) {
    analysis = 'batting';
    for (const shot of ['Defence', 'Drive', 'Leave']) if (path.includes(shot)) options.push(shot.toLowerCase());
  } else if (/^Bowling/.test(path)) {
    analysis = 'bowling';
    if (/pace/i.test(path)) options.push('pace');
    if (/spin/i.test(path)) options.push('spin');
  } else if (/Ground fielding/.test(path)) analysis = 'ground_fielding';
  else if (/Catch/.test(path)) analysis = 'catch';
  else if (/Throw/.test(path)) analysis = 'throw';
  else throw new Error(`content: unknown analysis type ${path}`);
  return { instruction: clean(m[2]), analysis, options };
}

function parseLesson(id: string, title: string, body: string[]): Lesson {
  const goal = /^\*\*Goal:\*\*\s*(.*?)\s*$/.exec(body.find((l) => l.startsWith('**Goal:**')) ?? '')?.[1];
  const why = /^\*\*Why it matters:\*\*\s*(.*?)\s*$/.exec(body.find((l) => l.startsWith('**Why it matters:**')) ?? '')?.[1];
  const tAt = body.indexOf('**THEORY**');
  const pAt = body.indexOf('**PRACTICAL**');
  if (tAt < 0 || pAt < 0) throw new Error(`content: ${id} has no THEORY or PRACTICAL`);
  const theoryLines = body.slice(tAt + 1, pAt);
  const practLines = body.slice(pAt + 1);

  // Scenarios: "  1. question" then "     _Answer:_ answer"
  const scenarios: Scenario[] = [];
  const sAt = theoryLines.findIndex((l) => l.startsWith('- **Match scenarios:**'));
  for (let i = sAt + 1; sAt >= 0 && i < theoryLines.length; i++) {
    const q = /^\s+\d+\.\s+(.*?)\s*$/.exec(theoryLines[i]);
    if (!q) continue;
    const a = /^\s+_Answer:_\s*(.*?)\s*$/.exec(theoryLines[i + 1] ?? '');
    if (!a) throw new Error(`content: ${id} scenario without an answer`);
    scenarios.push({ q: clean(q[1]), a: clean(a[1]) });
  }
  const deeper = theoryLines
    .map((l) => /^- \*\*Deeper: (.*?)\.?\*\*\s*(.*)$/.exec(l))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ title: m[1].replace(/\.$/, ''), text: clean(m[2]) }));

  const points = practLines.map((l) => /^\d+\.\s+(.*)$/.exec(l)?.[1]).filter((x): x is string => !!x).map(clean);
  const bandRaw = need(field(practLines, 'By age band'), `${id} bands`);
  const bandM = /^U11-U13:\s*(.*?)\s*U14-U17:\s*(.*?)\s*Adult:\s*(.*)$/.exec(bandRaw);
  if (!bandM) throw new Error(`content: ${id} bands not parsed`);
  const drillRaw = need(field(practLines, 'Drill'), `${id} drill`);
  const dM = /^Set-up:\s*(.*?)\s*Reps:\s*(.*?)\s*Progression:\s*(.*)$/.exec(drillRaw);
  if (!dM) throw new Error(`content: ${id} drill not parsed`);

  return {
    id, title,
    goal: clean(need(goal, `${id} goal`)),
    why: why ? clean(why) : undefined,
    written: true,
    theory: {
      howItWorks: clean(need(field(theoryLines, 'How it works'), `${id} how`)),
      whenToUse: clean(need(field(theoryLines, 'When to use it'), `${id} when`)),
      law: parseLaw(need(field(theoryLines, 'The Law'), `${id} law`)),
      whatTheBestDo: clean(need(field(theoryLines, 'What the best do'), `${id} best`)),
      illustrationBrief: clean(need(field(theoryLines, 'Theory illustration brief'), `${id} theory brief`)),
      deeper,
      scenarios,
    },
    practical: {
      points,
      fault: clean(need(field(practLines, 'Common fault'), `${id} fault`)),
      fix: clean(need(field(practLines, 'Fix'), `${id} fix`)),
      illustrationBrief: clean(need(field(practLines, 'Practical illustration brief'), `${id} practical brief`)),
      drill: { setup: clean(dM[1]), reps: clean(dM[2]), progression: clean(dM[3]) },
      bands: { u11_u13: clean(bandM[1]), u14_u17: clean(bandM[2]), adult: clean(bandM[3]) },
      film: parseFilm(need(field(practLines, 'Film this in Analysis'), `${id} film`)),
      passedWhen: clean(need(field(practLines, 'Passed when'), `${id} passed`)),
    },
  };
}

export function parseAcademy(md: string): AcademyContent {
  const lines = md.split('\n');
  const mapStart = lines.findIndex((l) => l.startsWith('### 3.3 Curriculum map'));
  const writtenStart = lines.findIndex((l) => l.startsWith('### 3.4 Foundation lessons'));
  const wellnessStart = lines.findIndex((l) => l.startsWith('## 4. Wellness'));
  if (mapStart < 0 || writtenStart < 0 || wellnessStart < 0) throw new Error('content: academy sections not found');

  // Curriculum map: levels > tracks > lesson titles and goals
  const levels: Level[] = [];
  let level: Level | null = null;
  let track: Track | null = null;
  for (const l of lines.slice(mapStart, writtenStart)) {
    const lv = /^#### (Foundation|Club|Performance)\b/.exec(l);
    if (lv) {
      const key = lv[1].toLowerCase();
      level = { id: `academy.${key}`, key, title: LEVEL_TITLES[key], tracks: [] };
      levels.push(level);
      continue;
    }
    if (!level) continue;
    const tr = /^\*\*(Batting|Bowling|Fielding|Game sense)\*\*$/.exec(l);
    if (tr) {
      const key = tr[1].toLowerCase().replace(' ', '');
      track = { id: `academy.${level.key}.${key}`, key, title: TRACK_TITLES[key], lessons: [] };
      level.tracks.push(track);
      continue;
    }
    const ls = /^- (academy\.[a-z]+\.[a-z]+\.L\d) \*\*(.+?)\*\*: (.+)$/.exec(l);
    if (ls && track) track.lessons.push({ id: ls[1], title: ls[2], goal: clean(ls[3]), written: false });
  }

  // Written lessons replace the map entries
  const heads: Array<{ at: number; id: string; title: string }> = [];
  for (let i = writtenStart; i < wellnessStart; i++) {
    const h = /^##### (academy\.[a-z]+\.[a-z]+\.L\d): (.+)$/.exec(lines[i]);
    if (h) heads.push({ at: i, id: h[1], title: h[2].trim() });
  }
  for (let n = 0; n < heads.length; n++) {
    const end = n + 1 < heads.length ? heads[n + 1].at : wellnessStart;
    // Stop at the next track or level heading so it is not read as lesson text
    let stop = end;
    for (let i = heads[n].at + 1; i < end; i++) if (/^#{1,4} /.test(lines[i])) { stop = i; break; }
    const lesson = parseLesson(heads[n].id, heads[n].title, lines.slice(heads[n].at + 1, stop));
    const [, lvKey, trKey] = heads[n].id.split('.');
    const t = levels.find((x) => x.key === lvKey)?.tracks.find((x) => x.key === trKey);
    const at = t?.lessons.findIndex((x) => x.id === lesson.id) ?? -1;
    if (!t || at < 0) throw new Error(`content: ${lesson.id} is not in the curriculum map`);
    if (t.lessons[at].title !== lesson.title) throw new Error(`content: ${lesson.id} title differs from the map`);
    t.lessons[at] = lesson;
  }
  return { content_version: CONTENT_VERSION, passMark: 70, levels };
}

// ── Wellness ──────────────────────────────────────────────────────────────────────────────────────────────────────

type Row = Record<string, string>;
function table(lines: string[], from: number): { rows: Row[]; end: number } {
  const header = lines[from].split('|').slice(1, -1).map((c) => c.trim());
  const rows: Row[] = [];
  let i = from + 2;
  for (; i < lines.length && lines[i].startsWith('|'); i++) {
    const cells = lines[i].split('|').slice(1, -1).map((c) => c.trim());
    const row: Row = {};
    header.forEach((h, n) => { row[h] = clean(cells[n] ?? ''); });
    rows.push(row);
  }
  return { rows, end: i };
}
const section = (lines: string[], startRe: RegExp, endRe: RegExp): string[] => {
  const a = lines.findIndex((l) => startRe.test(l));
  if (a < 0) throw new Error(`content: section ${startRe} not found`);
  let b = lines.length;
  for (let i = a + 1; i < lines.length; i++) if (endRe.test(lines[i])) { b = i; break; }
  return lines.slice(a + 1, b);
};
const bullets = (ls: string[]) => ls.map((l) => /^- (.*)$/.exec(l)?.[1]).filter((x): x is string => !!x);
const numbered = (ls: string[]) => ls.map((l) => /^\d+\.\s+(.*)$/.exec(l)?.[1]).filter((x): x is string => !!x).map(clean);
const nonEmpty = (ls: string[]) => ls.filter((l) => l.trim() !== '');
const noUnverified = clean;

export function parseWellness(md: string) {
  const all = md.split('\n');
  const a = all.findIndex((l) => l.startsWith('## 4. Wellness'));
  const b = all.findIndex((l) => l.startsWith('## 5. Open questions'));
  const w = all.slice(a, b);

  // Home
  const home = bullets(section(w, /^### Wellness home/, /^### /)).map((x) => {
    const m = /^\*\*(.+?)\*\*: (.*)$/.exec(x)!;
    return { title: m[1], note: clean(m[2]) };
  });

  // Overview
  const ov = section(w, /^### Overview/, /^### /);
  const checkins = bullets(ov.slice(ov.findIndex((l) => l.startsWith('Check-in')) + 1)).slice(0, 4).map((x) => {
    const m = /^\*\*(\w+)\*\*: 1 (.+?) \.\.\. 5 (.+)$/.exec(x)!;
    return { key: m[1].toLowerCase(), label: m[1], low: m[2], high: m[3] };
  });
  const tipLines = bullets(ov).filter((x) => /^\*\*(Lowest|All 4)/.test(x));
  const tips: Record<string, string> = {};
  for (const t of tipLines) {
    const m = /^\*\*(Lowest: (\w+)|All 4 or 5):\*\*\s*(.*)$/.exec(t)!;
    tips[m[2] ? m[2].toLowerCase() : 'good'] = clean(m[3]);
  }
  const cream = /^\*\*Cream card \(once\):\*\* \*(.+?)\* (.+?) Button: (.+?)\.$/.exec(ov.find((l) => l.startsWith('**Cream card')) ?? '')!;
  const overview = {
    id: 'wellness.overview',
    intro: ov.find((l) => l.startsWith('How are you today?'))!.trim(),
    checkins,
    tieRule: 'Sleep, then Soreness, then Stress, then Mood',
    trendEmpty: 'Your trend starts after 3 check-ins.',
    tips,
    under13Rule: clean(ov.find((l) => l.startsWith('Under 13 copy'))!.replace(/^Under 13 copy: /, '')),
    cream: { title: cream[1], body: clean(cream[2]), button: cream[3] },
  };

  // Mental skills
  const mental: Array<{ id: string; title: string; what: string; how: string[]; when: string; under13: string }> = [];
  const mStart = w.findIndex((l) => l.startsWith('### Mental Skills'));
  const mEnd = w.findIndex((l, i) => i > mStart && l.startsWith('### '));
  const mLines = w.slice(mStart, mEnd);
  const mHeads = mLines.map((l, i) => ({ l, i })).filter((x) => /^#### wellness\.mental\.\d/.test(x.l));
  mHeads.forEach((h, n) => {
    const body = mLines.slice(h.i + 1, n + 1 < mHeads.length ? mHeads[n + 1].i : undefined);
    const m = /^#### (wellness\.mental\.\d): (.+)$/.exec(h.l)!;
    const pick = (label: string) => new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.*)$`).exec(body.find((l) => l.startsWith(`**${label}:**`)) ?? '')?.[1] ?? '';
    mental.push({ id: m[1], title: m[2], what: pick('What it is'), how: numbered(body), when: pick('When to use it'), under13: pick('Under 13') });
  });

  // My Routine
  const rt = section(w, /^### My Routine/, /^### /);
  const blockLines = bullets(rt.slice(rt.indexOf('Blocks:') + 1, rt.indexOf('Starter routines:')));
  const blocks = blockLines.map((x) => { const m = /^\*\*(.+?)\*\*: (.*)$/.exec(x)!; return { title: m[1], note: m[2] }; });
  const starterLines = bullets(rt.slice(rt.indexOf('Starter routines:') + 1, rt.indexOf('How it works:')));
  const starters = starterLines.map((x) => {
    const m = /^\*\*(.+?)\*\*: (.*)$/.exec(x)!;
    return { title: m[1], blocks: m[2].split(',').map((s) => s.trim()) };
  });
  const routine = {
    id: 'wellness.routine',
    intro: 'Build the same simple routine for every match and net. Fewer than 8 blocks.',
    blocks, starters,
    how: numbered(rt.slice(rt.indexOf('How it works:'))),
    empty: rt.find((l) => l.startsWith('Empty state:'))!.replace(/^Empty state: /, ''),
    under13: rt.find((l) => l.startsWith('Under 13:'))!.replace(/^Under 13: /, ''),
  };

  // Recovery
  const rc = section(w, /^### Recovery and workload/, /^### Fitness/);
  const para = (label: string) => clean(new RegExp(`^\\*\\*${label}\\.\\*\\* (.*)$`).exec(rc.find((l) => l.startsWith(`**${label}.**`)) ?? '')?.[1] ?? '');
  const wl = rc.slice(rc.findIndex((l) => l.startsWith('#### Bowler workload')) + 1, rc.findIndex((l) => l.startsWith('#### Red flags')));
  const tableAfter = (heading: RegExp) => table(wl, wl.findIndex((l) => heading.test(l)) + 2).rows;
  const matchLimits = tableAfter(/^\*\*Match limits/).map((r) => ({ age: r['Age'], perSpell: Number(r['Overs per spell']), perDay: Number(r['Overs per day']) }));
  const weekly = tableAfter(/^\*\*Target overs per week/).map((r) => ({ age: r['Age'], target: r['Target overs per week'] }));
  const rest = tableAfter(/^\*\*Rest days after/).map((r) => ({ age: r['Age'], rest0: r["0 days' rest"], rest1: r["1 day's rest"], rest2: r["2 days' rest"] }));
  const backHead = wl.findIndex((l) => l.startsWith('**Overs to bowl in the first week back'));
  const back = table(wl, backHead + 2);
  const buildUp = back.rows.map((r) => ({ weeksOff: r['Weeks off bowling'], u11: r['11 and below'], u13: r['12-13'], u15: r['14-15'], u17: r['16-17'], u19: r['18-19'] }));
  const adultLine = wl.find((l) => l.startsWith('**Adults (20 and over)'))!;
  const adultLabel = /\*(Guidance only\.[^*]+)\*/.exec(adultLine)![1];
  const flagsStart = rc.findIndex((l) => l.startsWith('#### Red flags'));
  const flagLines = rc.slice(flagsStart + 1);
  const recovery = {
    id: 'wellness.recovery',
    sleep: para('Sleep'), hydration: para('Hydration'), coolDown: para('Cool-down'),
    workload: {
      who: clean(wl.find((l) => l.startsWith('Only for bowlers'))!),
      why: clean(wl.find((l) => l.startsWith('Fast bowling puts'))!),
      matchLimits,
      matchRules: bullets(wl.slice(wl.findIndex((l) => l.startsWith('**Match limits')), wl.findIndex((l) => l.startsWith('**Target overs')))).map(clean),
      weekly,
      rest,
      restRules: bullets(wl.slice(wl.findIndex((l) => l.startsWith('**Rest days after')), backHead)).map(clean),
      buildUp,
      buildUpNote: clean(wl.find((l) => l.startsWith('After a break of 2 weeks'))!),
      growth: clean(wl.find((l) => l.startsWith('Growing fast?'))!),
      adult: { label: adultLabel, spell: 7, day: 18, week: '24-28', band: '18 and 19' },
      logNote: clean(/^\*\*Overs log:\*\* Overs log: (.*)$/.exec(wl.find((l) => l.startsWith('**Overs log:**'))!)![1]),
    },
    redFlags: {
      items: bullets(flagLines).filter((x) => !x.startsWith('**')),
      footer: clean(flagLines.find((l) => l.startsWith('If any of these happen'))!),
      under13: flagLines.find((l) => l.startsWith('Under 13:'))!.replace(/^Under 13: /, ''),
    },
  };

  // Fitness
  const fx = section(w, /^### Fitness/, /^### Support/);
  const fitnessSessions = [] as Array<{ id: string; title: string; minutes: number; warmup: string; rows: Array<{ exercise: string; sets: string; note: string }>; note: string; cooldown: string }>;
  const fHeads = fx.map((l, i) => ({ l, i })).filter((x) => /^#### wellness\.fitness\.\d/.test(x.l));
  fHeads.forEach((h, n) => {
    const body = fx.slice(h.i + 1, n + 1 < fHeads.length ? fHeads[n + 1].i : undefined);
    const m = /^#### (wellness\.fitness\.\d): (.+?) \((\d+) minutes\)$/.exec(h.l)!;
    const t = table(body, body.findIndex((l) => l.startsWith('| Exercise')));
    fitnessSessions.push({
      id: m[1], title: m[2], minutes: Number(m[3]),
      warmup: noUnverified(body.find((l) => l.startsWith('Warm-up:'))!.replace(/^Warm-up: /, '')),
      rows: t.rows.map((r) => ({ exercise: r['Exercise'], sets: r['Sets and reps'], note: r['Coaching note'] })),
      note: noUnverified(body.find((l) => l.startsWith('Note:'))!.replace(/^Note: /, '')),
      cooldown: body.find((l) => l.startsWith('Cool-down:'))!.replace(/^Cool-down: /, ''),
    });
  });
  const fitness = {
    id: 'wellness.fitness',
    intro: noUnverified(fx.find((l) => l.startsWith('Under 18:'))!),
    sessions: fitnessSessions,
    doneNote: fx.find((l) => l.startsWith('After a session'))!,
  };

  // Support
  const sp = section(w, /^### Support/, /^### |^## /);
  const t = table(sp, sp.findIndex((l) => l.startsWith('| Who')));
  const support = {
    id: 'wellness.support',
    intro: sp.find((l) => l.startsWith('You do not need'))!,
    rows: t.rows.map((r) => ({ who: r['Who'], how: r['How'], note: r['Notes'], source: r['Source'] })),
    danger: /^\*\*(.+)\*\*$/.exec(sp.find((l) => l.startsWith('**If you or someone'))!)![1],
    under13: sp.find((l) => l.startsWith('Under 13:'))!.replace(/^Under 13: /, ''),
    footer: sp.find((l) => l.startsWith('Calm wording.'))!,
  };

  // Sources, for a small footer on Recovery and Support
  const srcStart = all.findIndex((l) => l.startsWith('## 7. Sources'));
  const sources: Record<string, { title: string; url: string }> = {};
  for (const l of all.slice(srcStart)) {
    const m = /^- \*\*(S\d)\*\* (.+?): (https?:\/\/\S+)/.exec(l);
    if (m) sources[m[1]] = { title: m[2].replace(/ \(.*$/, ''), url: m[3] };
  }

  return { content_version: CONTENT_VERSION, home, overview, mental, routine, recovery, fitness, support, sources };
}

/** UNVERIFIED notes and sources, kept for the team and out of the player UI */
export function notes(md: string): string {
  const lines = md.split('\n');
  const a = lines.findIndex((l) => l.startsWith('## 5. Open questions'));
  return `# Content notes (not shown to players)\n\nFrom content/academy-wellness-v1.md, sections 5 to 7. Generated by npm run content:build.\n\n${lines.slice(a).join('\n')}`;
}
