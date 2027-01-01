// Draws a V8 PDF: navy hero, ivory page, Barlow Condensed display, Inter body.

import { readFileSync } from 'fs';
import { join } from 'path';
import { PDFDocument, clip, endPath, popGraphicsState, pushGraphicsState, rectangle, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { ReportBlock, ReportDoc, ReportStill } from './model';
import { CARBON, FOREST, IVORY, LIME, MUTED, NAVY, RULE, hexRgb } from './theme';
import { plainReportText } from './text';

const PAGE = { w: 595.28, h: 841.89 };
const MARGIN = 32;
const CONTENT_W = PAGE.w - MARGIN * 2;
const FOOTER = 56;
const BODY = 10.5;
const LEAD = 15;
const WHITE = '#ffffff';
const BAND = '#e7efe4';
const ZEBRA = '#f7f6f2';

const colour = (hex: string) => {
  const c = hexRgb(hex);
  return rgb(c.r, c.g, c.b);
};

function fontPath(name: string): string {
  return join(process.cwd(), 'src/lib/reports/fonts', name);
}

function logoPath(): string {
  return join(process.cwd(), 'public/brand/logo-horizontal-on-dark.png');
}

type Fonts = { display: PDFFont; displayBold: PDFFont; body: PDFFont; bodyBold: PDFFont };

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = plainReportText(text).split(' ').filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= width) line = next;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function trackedWidth(text: string, font: PDFFont, size: number, tracking: number): number {
  const chars = [...plainReportText(text).toUpperCase()];
  return chars.reduce((sum, ch, i) => sum + font.widthOfTextAtSize(ch, size) + (i ? tracking : 0), 0);
}

function drawTracked(page: PDFPage, text: string, x: number, y: number, font: PDFFont, size: number, color: ReturnType<typeof colour>, tracking = 0.7) {
  let cx = x;
  for (const ch of [...plainReportText(text).toUpperCase()]) {
    page.drawText(ch, { x: cx, y, size, font, color });
    cx += font.widthOfTextAtSize(ch, size) + tracking;
  }
}

function scoreOf(value: string): number | null {
  const n = Number(String(value).replace(/[^0-9.+-]/g, ''));
  return Number.isFinite(n) && /[0-9]/.test(value) ? n : null;
}

function pillOf(score: number | null, status?: string): 'On target' | 'Close' | 'Work on' | 'Not counted' {
  if (status === 'Not counted' || score == null) return 'Not counted';
  if (score >= 85) return 'On target';
  if (score >= 70) return 'Close';
  return 'Work on';
}

function pillFill(pill: string): string {
  if (pill === 'On target' || pill === 'Stuck') return FOREST;
  if (pill === 'Close' || pill === 'Not yet') return '#F0E2BE';
  if (pill === 'Work on') return NAVY;
  return RULE;
}

function pillInk(pill: string): string {
  if (pill === 'Close' || pill === 'Not counted' || pill === 'Not yet') return CARBON;
  return IVORY;
}

function phaseOf(text: string, label: string): string {
  const read = /Read from: ([^.]+)/.exec(text);
  if (read) {
    const raw = read[1].toLowerCase();
    if (raw.includes('stance')) return 'Stance';
    if (raw.includes('downswing')) return 'Downswing';
    if (raw.includes('contact')) return 'Contact';
    if (raw.includes('release')) return 'Release';
    return plainReportText(read[1]);
  }
  if (/stance/i.test(label)) return 'Stance';
  if (/bat angle|downswing/i.test(label)) return 'Downswing';
  if (/contact|head stability|balance|eyes on|front foot|back foot|shoulder/i.test(label)) return 'Contact';
  return '';
}

function readingOf(text: string): string {
  const m = /Reading (.+?)(?:\. Target|\. Read from|$)/.exec(text);
  return m ? plainReportText(m[1].replace(/\.$/, '')) : '';
}

function unitOfReading(reading: string): string {
  if (/\bdeg\b/.test(reading)) return 'deg';
  if (/trunk lengths/.test(reading)) return 'trunk lengths';
  if (/km\/h/.test(reading)) return 'km/h';
  return reading ? 'score' : '';
}

class Cursor {
  doc: PDFDocument;
  fonts: Fonts;
  page: PDFPage;
  y: number;
  logo: Awaited<ReturnType<PDFDocument['embedPng']>> | null;
  meta: { title: string; name: string; date: string; kind: string };
  pageIndex = 0;

  constructor(doc: PDFDocument, fonts: Fonts, logo: Cursor['logo'], meta: Cursor['meta']) {
    this.doc = doc;
    this.fonts = fonts;
    this.logo = logo;
    this.meta = meta;
    this.page = doc.addPage([PAGE.w, PAGE.h]);
    this.y = PAGE.h;
    this.laterHeader();
  }

  paint() {
    this.page.drawRectangle({ x: 0, y: 0, width: PAGE.w, height: PAGE.h, color: colour(IVORY) });
  }

  laterHeader() {
    this.paint();
    this.page.drawRectangle({ x: 0, y: PAGE.h - 40, width: PAGE.w, height: 40, color: colour(NAVY) });
    this.page.drawRectangle({ x: 0, y: PAGE.h - 44, width: PAGE.w, height: 4, color: colour(LIME) });
    if (this.logo) {
      const h = 18;
      const w = (this.logo.width / this.logo.height) * h;
      this.page.drawImage(this.logo, { x: MARGIN, y: PAGE.h - 30, width: w, height: h });
    }
    drawTracked(this.page, this.meta.title, MARGIN + 120, PAGE.h - 26, this.fonts.body, 8, colour(IVORY), 0.6);
    const right = `${plainReportText(this.meta.name)}   ${plainReportText(this.meta.date)}`;
    const rw = this.fonts.body.widthOfTextAtSize(right, 10);
    this.page.drawText(right, { x: PAGE.w - MARGIN - rw, y: PAGE.h - 26, size: 10, font: this.fonts.body, color: colour(IVORY) });
    this.y = PAGE.h - 60;
  }

  ensure(need: number, floor = FOOTER) {
    if (this.y - need > floor) return;
    this.page = this.doc.addPage([PAGE.w, PAGE.h]);
    this.pageIndex += 1;
    this.y = PAGE.h;
    this.laterHeader();
  }

  heading(text: string) {
    this.ensure(28);
    this.y -= 8;
    drawTracked(this.page, text, MARGIN, this.y - 10, this.fonts.bodyBold, 8, colour(FOREST), 0.8);
    this.y -= 20;
  }

  para(text: string, size = BODY, width = CONTENT_W, x = MARGIN) {
    const lines = wrap(text, this.fonts.body, size, width);
    for (const line of lines) {
      this.ensure(LEAD);
      this.page.drawText(line, { x, y: this.y - size, size, font: this.fonts.body, color: colour(CARBON) });
      this.y -= LEAD;
    }
    this.y -= 4;
  }

  muted(text: string, width = CONTENT_W, x = MARGIN) {
    const lines = wrap(text, this.fonts.body, 8, width);
    for (const line of lines) {
      this.ensure(12);
      this.page.drawText(line, { x, y: this.y - 8, size: 8, font: this.fonts.body, color: colour(MUTED) });
      this.y -= 12;
    }
  }
}

async function loadFonts(doc: PDFDocument): Promise<Fonts> {
  doc.registerFontkit(fontkit);
  const [display, displayBold, body, bodyBold] = await Promise.all([
    doc.embedFont(readFileSync(fontPath('BarlowCondensed-Bold.ttf'))),
    doc.embedFont(readFileSync(fontPath('BarlowCondensed-ExtraBold.ttf'))),
    doc.embedFont(readFileSync(fontPath('Inter-Regular.ttf'))),
    doc.embedFont(readFileSync(fontPath('Inter-SemiBold.ttf'))),
  ]);
  return { display, displayBold, body, bodyBold };
}

function chip(cur: Cursor, text: string, x: number, y: number, fill: string, ink: string): number {
  const label = plainReportText(text);
  const w = cur.fonts.bodyBold.widthOfTextAtSize(label, 8) + 16;
  cur.page.drawRectangle({ x, y, width: w, height: 16, color: colour(fill) });
  cur.page.drawText(label, { x: x + 8, y: y + 4, size: 8, font: cur.fonts.bodyBold, color: colour(ink) });
  return w;
}

function heroOf(report: ReportDoc) {
  const verdict = report.blocks.find((b) => b.type === 'verdict');
  const stat = report.blocks.find((b) => b.type === 'stat');
  const scale = report.blocks.find((b) => b.type === 'scale');
  const worm = report.blocks.find((b) => b.type === 'worm');
  const meta = report.blocks.find((b) => b.type === 'para' && /Filmed |overs\.|Right-hand|Left-hand/.test(b.text));
  const markText = stat && stat.type === 'stat' ? stat.value : null;
  const mark = markText ? scoreOf(markText) : worm && worm.type === 'worm' ? [...worm.marks].reverse().find((m) => m != null) ?? null : null;
  const average = scale && scale.type === 'scale' ? scale.average : worm && worm.type === 'worm' ? (() => {
    const nums = worm.marks.filter((m): m is number => m != null);
    return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
  })() : null;
  const counted = report.blocks.some((b) => b.type === 'table' && b.rows.some((r) => r.includes('Not counted') || r.includes('n/c')));
  const label = stat && stat.type === 'stat' ? stat.label : report.kind === 'net-lab' ? 'Runs' : report.kind === 'wellness' ? 'Check-in days' : 'Mark';
  const unit = report.kind === 'wellness' ? 'days' : label === 'Runs' ? 'runs' : markText && /km\/h/.test(markText) ? 'km/h' : 'out of 100';
  let delta = report.kind === 'net-lab' ? 'Session total' : report.kind === 'squad' ? 'Planning average' : report.kind === 'wellness' ? 'Last 4 weeks' : 'No earlier Mark';
  if (scale && scale.type === 'scale' && scale.averageLabel === 'Last session' && mark != null && scale.average != null) {
    const d = Math.round((mark - scale.average) * 10) / 10;
    delta = d === 0 ? 'Level with last session' : `${d > 0 ? '+' : ''}${d} vs last session`;
  } else if (report.kind === 'parent' && mark != null && worm && worm.type === 'worm') {
    const first = worm.marks.find((m) => m != null);
    if (first != null) {
      const d = Math.round(mark - first);
      delta = d === 0 ? 'Level with the start' : d > 0 ? `Up ${d} from the start` : `Down ${Math.abs(d)} from the start`;
    }
  } else if (mark != null && average != null && report.kind !== 'net-lab' && report.kind !== 'squad' && report.kind !== 'wellness') {
    const d = Math.round((mark - average) * 10) / 10;
    delta = d === 0 ? 'Level with own average' : `${d > 0 ? '+' : ''}${d} vs own average`;
  }
  const confidence = report.kind === 'wellness'
    ? (Number(markText) >= 8 ? 'Enough to judge' : 'Not enough yet')
    : mark == null ? 'Not counted' : counted ? 'Some measures not counted' : 'Counted';
  return {
    verdict: verdict && verdict.type === 'verdict' ? verdict.text : report.title,
    markText: markText ?? (mark == null ? 'n/c' : String(mark)),
    label,
    unit,
    delta,
    confidence,
    meta: meta && meta.type === 'para' ? meta.text.replace(/\.?\s*Filmed [^.]+/i, '').replace(/\.$/, '') : '',
    skip: new Set([verdict, stat, meta].filter(Boolean)),
  };
}

function drawHero(cur: Cursor, report: ReportDoc) {
  const hero = heroOf(report);
  const verdictGuess = wrap(hero.verdict, cur.fonts.displayBold, 30, CONTENT_W);
  const verdictSize = verdictGuess.length > 2 ? 28 : 32;
  const verdictLines = wrap(hero.verdict, cur.fonts.displayBold, verdictSize, CONTENT_W).slice(0, 3);
  const number = plainReportText(hero.markText);
  const numSize = number.length > 5 ? 80 : number.length > 4 ? 96 : 96;
  const heroH = 28 + verdictLines.length * 34 + numSize + 40;
  const heroBottom = PAGE.h - 36 - heroH;
  cur.page.drawRectangle({ x: 0, y: heroBottom, width: PAGE.w, height: 36 + heroH, color: colour(NAVY) });
  cur.page.drawRectangle({ x: 0, y: heroBottom - 4, width: PAGE.w, height: 4, color: colour(LIME) });
  if (cur.logo) {
    const h = 18;
    const w = (cur.logo.width / cur.logo.height) * h;
    cur.page.drawImage(cur.logo, { x: MARGIN, y: PAGE.h - 28, width: w, height: h });
  }
  drawTracked(cur.page, report.title, MARGIN + 118, PAGE.h - 24, cur.fonts.body, 8, colour(IVORY), 0.6);
  const headerMeta = plainReportText(`${report.name}   ${report.date}`);
  const mw = cur.fonts.body.widthOfTextAtSize(headerMeta, 10.5);
  cur.page.drawText(headerMeta, { x: PAGE.w - MARGIN - mw, y: PAGE.h - 24, size: 10.5, font: cur.fonts.body, color: colour(IVORY) });

  let y = PAGE.h - 54;
  verdictLines.forEach((line) => {
    cur.page.drawText(line, { x: MARGIN, y: y - 26, size: verdictSize, font: cur.fonts.displayBold, color: colour(IVORY) });
    y -= 34;
  });
  const numY = heroBottom + 28;
  cur.page.drawText(number, { x: MARGIN, y: numY, size: numSize, font: cur.fonts.displayBold, color: colour(IVORY) });
  drawTracked(cur.page, hero.unit, MARGIN, heroBottom + 12, cur.fonts.body, 8, colour(IVORY), 0.7);
  const numW = cur.fonts.displayBold.widthOfTextAtSize(number, numSize);
  const side = MARGIN + Math.max(156, numW + 24);
  drawTracked(cur.page, hero.label, side, numY + numSize - 16, cur.fonts.body, 8, colour(IVORY), 0.7);
  let cx = side;
  cx += chip(cur, hero.delta, cx, numY + 40, LIME, NAVY) + 8;
  chip(cur, hero.confidence, cx, numY + 40, '#1c3a30', IVORY);
  const shot = plainReportText(hero.meta);
  const metaRow = [report.name, report.date, shot].filter(Boolean).join('   ');
  cur.page.drawText(plainReportText(metaRow), { x: side, y: numY + 16, size: 10.5, font: cur.fonts.body, color: colour(IVORY) });
  cur.y = heroBottom - 16;
  return hero.skip;
}

function drawBullet(cur: Cursor, mark: number | null, average: number | null, note: string, averageLabel = 'Own average') {
  cur.ensure(56);
  const x = MARGIN;
  const y = cur.y - 28;
  const w = CONTENT_W;
  cur.page.drawRectangle({ x, y, width: w, height: 12, color: colour(RULE) });
  cur.page.drawRectangle({ x: x + w * 0.85, y, width: w * 0.15, height: 12, color: colour(BAND) });
  const at = (v: number) => x + Math.max(0, Math.min(100, v)) / 100 * w;
  if (mark != null) cur.page.drawRectangle({ x, y, width: Math.max(2, at(mark) - x), height: 12, color: colour(FOREST) });
  if (average != null) {
    cur.page.drawRectangle({ x: at(average) - 1, y: y - 4, width: 2, height: 20, color: colour(NAVY) });
    const label = `${averageLabel} ${Math.round(average)}`;
    cur.page.drawText(label, { x: Math.max(x, Math.min(at(average) - 36, PAGE.w - MARGIN - 80)), y: y + 16, size: 8, font: cur.fonts.body, color: colour(NAVY) });
  }
  if (mark != null) cur.page.drawCircle({ x: at(mark), y: y + 6, size: 5, color: colour(NAVY) });
  cur.page.drawText('0', { x, y: y - 14, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.page.drawText('85 on target', { x: x + w * 0.85 - 16, y: y - 14, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.page.drawText('100', { x: x + w - 16, y: y - 14, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.y -= 48;
  cur.muted(note);
}

function axisRange(values: number[]) {
  const nums = values.filter((v) => Number.isFinite(v));
  if (!nums.length) return { min: 0, max: 100 };
  const lo = Math.min(...nums, 85);
  const hi = Math.max(...nums, 85);
  const pad = Math.max(6, (hi - lo) * 0.18);
  return { min: Math.max(0, Math.floor((lo - pad) / 5) * 5), max: Math.min(100, Math.ceil((hi + pad) / 5) * 5) };
}

function drawWorm(cur: Cursor, marks: Array<number | null>, rolling: Array<number | null>, bestIndex: number, latestIndex: number, h = 168) {
  const axis = 28;
  cur.ensure(h + 32);
  const x = MARGIN + axis;
  const y = cur.y - h;
  const w = CONTENT_W - axis;
  const nums = marks.filter((m): m is number => m != null);
  const range = axisRange(nums);
  const span = Math.max(1, range.max - range.min);
  cur.page.drawRectangle({ x, y, width: w, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.6 });
  const bandTop = y + ((Math.min(100, range.max) - range.min) / span) * h;
  const bandBot = y + ((Math.max(range.min, 85) - range.min) / span) * h;
  if (range.max >= 85) cur.page.drawRectangle({ x, y: bandBot, width: w, height: Math.max(0, bandTop - bandBot), color: colour(BAND) });
  for (const tick of [range.min, Math.round((range.min + range.max) / 2), 85, range.max].filter((v, i, a) => a.indexOf(v) === i)) {
    if (tick < range.min || tick > range.max) continue;
    const ty = y + ((tick - range.min) / span) * h;
    cur.page.drawLine({ start: { x, y: ty }, end: { x: x + w, y: ty }, thickness: 0.4, color: colour(RULE) });
    cur.page.drawText(String(tick), { x: MARGIN, y: ty - 3, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  }
  const n = Math.max(1, marks.length - 1);
  const pt = (i: number, v: number) => ({ x: x + 12 + (i / n) * (w - 24), y: y + 10 + ((Math.max(range.min, Math.min(range.max, v)) - range.min) / span) * (h - 20) });
  let prev: { x: number; y: number } | null = null;
  marks.forEach((m, i) => {
    if (m == null) { prev = null; return; }
    const p = pt(i, m);
    if (prev) cur.page.drawLine({ start: prev, end: p, thickness: 1.8, color: colour(NAVY) });
    const latest = i === latestIndex;
    cur.page.drawCircle({ x: p.x, y: p.y, size: latest ? 5.5 : i === bestIndex ? 4 : 2.8, color: colour(latest ? NAVY : FOREST) });
    if (latest) cur.page.drawCircle({ x: p.x, y: p.y, size: 8, borderColor: colour(LIME), borderWidth: 1.4 });
    prev = p;
  });
  let prevR: { x: number; y: number } | null = null;
  rolling.forEach((m, i) => {
    if (m == null) { prevR = null; return; }
    const p = pt(i, m);
    if (prevR) cur.page.drawLine({ start: prevR, end: p, thickness: 1, color: colour(MUTED), dashArray: [3, 2] });
    prevR = p;
  });
  cur.y -= h + 8;
  cur.muted(`Axis ${range.min} to ${range.max}. Shaded band is on target, 85 and above. The latest point is ringed.`);
}

function drawSpeedStrip(cur: Cursor, speeds: number[]) {
  if (!speeds.length) return;
  cur.ensure(80);
  cur.heading('Release speed estimate');
  const x = MARGIN;
  const h = 30;
  const y = cur.y - h;
  const w = CONTENT_W;
  const lo = Math.min(...speeds);
  const hi = Math.max(...speeds);
  const pad = Math.max(4, (hi - lo) * 0.2);
  const min = Math.floor(lo - pad);
  const max = Math.ceil(hi + pad);
  const span = Math.max(1, max - min);
  cur.page.drawRectangle({ x, y, width: w, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.6 });
  cur.page.drawRectangle({ x: x + 8, y: y + 14, width: w - 16, height: 6, color: colour(RULE) });
  if (hi > lo) {
    const x0 = x + 8 + ((lo - min) / span) * (w - 16);
    const x1 = x + 8 + ((hi - min) / span) * (w - 16);
    cur.page.drawRectangle({ x: x0, y: y + 14, width: Math.max(2, x1 - x0), height: 6, color: colour(BAND) });
  }
  speeds.forEach((speed) => {
    const px = x + 8 + ((speed - min) / span) * (w - 16);
    cur.page.drawCircle({ x: px, y: y + 17, size: 5, color: colour(NAVY) });
    const label = `${speed}`;
    const tw = cur.fonts.bodyBold.widthOfTextAtSize(label, 8);
    cur.page.drawText(label, { x: px - tw / 2, y: y + 24, size: 8, font: cur.fonts.bodyBold, color: colour(NAVY) });
  });
  cur.page.drawText(`${min} km/h`, { x: x + 8, y: y + 4, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  const hiLabel = `${max} km/h`;
  cur.page.drawText(hiLabel, { x: x + w - 8 - cur.fonts.body.widthOfTextAtSize(hiLabel, 8), y: y + 4, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.y -= h + 8;
  cur.muted('Estimate at release. Each point is an estimated instantaneous speed at release, not radar-validated.');
}

function drawPitch(cur: Cursor, block: Extract<ReportBlock, { type: 'pitch' }>) {
  const after = block.speeds?.length ? 360 : 176;
  const h = Math.min(block.speeds?.length ? 118 : 210, Math.max(108, cur.y - FOOTER - after));
  const w = 292;
  const axis = 52;
  cur.ensure(h + 72);
  const x = MARGIN + axis;
  const y = cur.y - h;
  const lengths = ['yorker', 'full', 'good', 'short'];
  const shades = ['#d7e4d0', '#f4f7f0', '#e4eedc', '#cfdcc8'];
  lengths.forEach((length, i) => {
    const bandY = y + (i * h) / 4;
    cur.page.drawRectangle({ x, y: bandY, width: w, height: h / 4, color: colour(shades[i]) });
    const label = length === 'yorker' ? 'Yorker' : length[0].toUpperCase() + length.slice(1);
    const lw = cur.fonts.body.widthOfTextAtSize(label, 8);
    cur.page.drawText(label, { x: x - 8 - lw, y: bandY + h / 8 - 3, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  });
  cur.page.drawRectangle({ x, y, width: w, height: h, borderColor: colour(FOREST), borderWidth: 1 });
  const lines = ['wide_off', 'off', 'middle', 'leg', 'down_leg'];
  ['Wd off', 'Off', 'Mid', 'Leg', 'Dn leg'].forEach((label, i) => {
    const tw = cur.fonts.body.widthOfTextAtSize(label, 8);
    cur.page.drawText(label, { x: x + ((i + 0.5) * w) / 5 - tw / 2, y: y - 14, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  });
  for (const ball of block.balls.filter((b) => b.line || b.length || b.pitch)) {
    let px: number;
    let py: number;
    if (ball.pitch) {
      px = x + Math.max(0.04, Math.min(0.96, ball.pitch.x)) * w;
      py = y + Math.max(0.04, Math.min(0.96, ball.pitch.y)) * h;
    } else {
      const li = Math.max(0, lines.indexOf(ball.line ?? 'middle'));
      const gi = Math.max(0, lengths.indexOf(ball.length ?? 'good'));
      px = x + ((li + 0.5) * w) / 5;
      py = y + ((gi + 0.5) * h) / 4;
    }
    const fill = ball.wicket ? CARBON : ball.runs && ball.runs >= 4 ? NAVY : FOREST;
    const ring = ball.wicket || (ball.runs && ball.runs >= 4) ? IVORY : LIME;
    cur.page.drawCircle({ x: px, y: py, size: 5.5, color: colour(fill), borderColor: colour(ring), borderWidth: 1.2 });
  }
  if (block.outcomes?.length) {
    const tx = x + w + 16;
    const tw = PAGE.w - MARGIN - tx;
    const cols = [tw * 0.34, tw * 0.22, tw * 0.22, tw * 0.22];
    const headers = ['Length', 'Balls', 'Runs', 'Wickets'];
    let ty = cur.y;
    cur.page.drawRectangle({ x: tx, y: ty - 20, width: tw, height: 20, color: colour(NAVY) });
    let hx = tx;
    headers.forEach((label, i) => {
      const text = plainReportText(label);
      const right = i > 0;
      const twid = cur.fonts.bodyBold.widthOfTextAtSize(text, 8);
      cur.page.drawText(text, { x: right ? hx + cols[i] - 6 - twid : hx + 4, y: ty - 14, size: 8, font: cur.fonts.bodyBold, color: colour(IVORY) });
      hx += cols[i];
    });
    ty -= 20;
    block.outcomes.forEach((row, ri) => {
      cur.page.drawRectangle({ x: tx, y: ty - 18, width: tw, height: 18, color: colour(ri % 2 === 0 ? WHITE : ZEBRA) });
      const cells = [row.length, row.balls, row.runs, row.wickets];
      let cx = tx;
      cells.forEach((cell, i) => {
        const text = plainReportText(cell);
        const twid = cur.fonts.body.widthOfTextAtSize(text, 10);
        cur.page.drawText(text, { x: i > 0 ? cx + cols[i] - 6 - twid : cx + 4, y: ty - 13, size: 10, font: cur.fonts.body, color: colour(CARBON) });
        cx += cols[i];
      });
      ty -= 18;
    });
    const legend = [
      { fill: FOREST, ring: LIME, label: 'Scoring shot' },
      { fill: NAVY, ring: IVORY, label: 'Boundary' },
      { fill: CARBON, ring: IVORY, label: 'Wicket' },
    ];
    let lx = tx;
    const ly = ty - 14;
    legend.forEach((item) => {
      cur.page.drawCircle({ x: lx + 5, y: ly, size: 4, color: colour(item.fill), borderColor: colour(item.ring), borderWidth: 1 });
      cur.page.drawText(item.label, { x: lx + 12, y: ly - 3, size: 8, font: cur.fonts.body, color: colour(MUTED) });
      lx += 12 + cur.fonts.body.widthOfTextAtSize(item.label, 8) + 6;
    });
    ty -= 22;
    cur.y = Math.min(cur.y - h, ty) - 16;
  } else {
    cur.y -= h + 24;
  }
  cur.muted(block.balls.some((b) => b.pitch) ? 'Top-down pitch map. Batter at the bottom. Bounce points from ball tracking. Forest with a lime ring is a scoring shot, navy is a boundary, carbon is a wicket.' : 'Top-down pitch map. Batter at the bottom. Marks sit in the recorded line and length zone. Forest with a lime ring is a scoring shot, navy is a boundary, carbon is a wicket. Bounce coordinates were not saved.');
  if (block.speeds?.length) drawSpeedStrip(cur, block.speeds);
}

function splitReading(reading: string): { value: string; unit: string } {
  const m = /^(-?\d+(?:\.\d+)?)\s+(.+)$/.exec(reading);
  if (m) return { value: m[1], unit: m[2] };
  if (!reading || reading === 'n/c') return { value: 'n/c', unit: '' };
  return { value: reading, unit: 'score' };
}

function drawScorecard(cur: Cursor, block: Extract<ReportBlock, { type: 'table' }>) {
  const measure = block.headers[0] === 'Measure' && (block.headers[1] === 'Score' || block.headers[1] === 'Today');
  if (!measure) {
    drawPlainTable(cur, block);
    return;
  }
  const session = block.headers[1] === 'Today';
  const cols = session
    ? [CONTENT_W * 0.25, CONTENT_W * 0.13, CONTENT_W * 0.08, CONTENT_W * 0.075, CONTENT_W * 0.075, CONTENT_W * 0.19, CONTENT_W * 0.20]
    : [CONTENT_W * 0.26, CONTENT_W * 0.12, CONTENT_W * 0.10, CONTENT_W * 0.12, CONTENT_W * 0.17, CONTENT_W * 0.08, CONTENT_W * 0.15];
  const headers = session
    ? ['Measure', 'Phase', 'Today', 'Unit', 'Last', 'Against target', 'Status']
    : ['Measure', 'Phase', 'Reading', 'Unit', 'Against target', block.headers[1], 'Status'];
  const colX = (i: number) => MARGIN + cols.slice(0, i).reduce((a, b) => a + b, 0);
  const rowH = session ? 20 : 22;
  const tableH = 20 + block.rows.length * rowH + 8;
  if (tableH < PAGE.h - 120 && cur.y - tableH < FOOTER) cur.ensure(tableH);
  cur.ensure(22 + rowH);
  cur.page.drawRectangle({ x: MARGIN, y: cur.y - 20, width: CONTENT_W, height: 20, color: colour(NAVY) });
  headers.forEach((h, i) => {
    const right = session ? i === 2 || i === 4 : i === 2 || i === 5;
    if (right) {
      const label = plainReportText(h).toUpperCase();
      const tw = trackedWidth(label, cur.fonts.bodyBold, 8, 0.2);
      drawTracked(cur.page, h, colX(i) + cols[i] - 6 - tw, cur.y - 13, cur.fonts.bodyBold, 8, colour(IVORY), 0.2);
    } else drawTracked(cur.page, h, colX(i) + 4, cur.y - 13, cur.fonts.bodyBold, 8, colour(IVORY), 0.2);
  });
  cur.y -= 20;
  block.rows.forEach((row, ri) => {
    const label = row[0] ?? '';
    const score = scoreOf(row[1] ?? '');
    const status = row[2] === 'Not counted' || row[1] === 'n/c' ? 'Not counted' : row[2];
    const means = row[3] ?? row[2] ?? '';
    const phase = phaseOf(means, label);
    const measured = readingOf(means);
    const split = session
      ? { value: score == null ? 'n/c' : String(Math.round(score)), unit: 'score', last: row[2] && row[2] !== 'No earlier session' ? row[2] : 'n/c' }
      : { ...splitReading(measured || (score == null ? 'n/c' : String(Math.round(score)))), last: '' };
    const pill = pillOf(score, status === 'Not counted' ? 'Not counted' : undefined);
    const pageBefore = cur.pageIndex;
    cur.ensure(rowH + 20);
    if (cur.pageIndex !== pageBefore) {
      cur.page.drawRectangle({ x: MARGIN, y: cur.y - 20, width: CONTENT_W, height: 20, color: colour(NAVY) });
      headers.forEach((h, i) => {
        const right = session ? i === 2 || i === 4 : i === 2 || i === 5;
        if (right) {
          const tw = trackedWidth(h, cur.fonts.bodyBold, 8, 0.2);
          drawTracked(cur.page, h, colX(i) + cols[i] - 6 - tw, cur.y - 13, cur.fonts.bodyBold, 8, colour(IVORY), 0.2);
        } else drawTracked(cur.page, h, colX(i) + 4, cur.y - 13, cur.fonts.bodyBold, 8, colour(IVORY), 0.2);
      });
      cur.y -= 20;
    }
    cur.page.drawRectangle({ x: MARGIN, y: cur.y - rowH, width: CONTENT_W, height: rowH, color: colour(ri % 2 === 0 ? WHITE : ZEBRA) });
    const name = plainReportText(label);
    const nameSize = cur.fonts.bodyBold.widthOfTextAtSize(name, 10) > cols[0] - 8 ? 9.5 : 10;
    cur.page.drawText(name, { x: colX(0) + 4, y: cur.y - (session ? 13 : 14), size: nameSize, font: cur.fonts.bodyBold, color: colour(CARBON) });
    if (phase) {
      const pw = Math.min(cols[1] - 8, cur.fonts.body.widthOfTextAtSize(phase, 8) + 10);
      cur.page.drawRectangle({ x: colX(1) + 4, y: cur.y - 17, width: pw, height: 13, color: colour(BAND) });
      cur.page.drawText(phase, { x: colX(1) + 8, y: cur.y - 14, size: 8, font: cur.fonts.body, color: colour(FOREST) });
    }
    const reading = plainReportText(split.value);
    const rw = cur.fonts.bodyBold.widthOfTextAtSize(reading, 10);
    cur.page.drawText(reading, { x: colX(2) + cols[2] - 6 - rw, y: cur.y - 15, size: 10, font: cur.fonts.bodyBold, color: colour(CARBON) });
    cur.page.drawText(plainReportText(split.unit), { x: colX(3) + 4, y: cur.y - 15, size: 8, font: cur.fonts.body, color: colour(MUTED) });
    if (session) {
      const last = plainReportText(split.last);
      const lw = cur.fonts.bodyBold.widthOfTextAtSize(last, 10);
      cur.page.drawText(last, { x: colX(4) + cols[4] - 6 - lw, y: cur.y - 15, size: 10, font: cur.fonts.bodyBold, color: colour(CARBON) });
    }
    const barCol = session ? 5 : 4;
    const barX = colX(barCol) + 4;
    const barW = cols[barCol] - 10;
    cur.page.drawRectangle({ x: barX, y: cur.y - 15, width: barW, height: 6, color: colour(RULE) });
    if (score != null) cur.page.drawRectangle({ x: barX, y: cur.y - 15, width: Math.max(2, (Math.min(100, score) / 100) * barW), height: 6, color: colour(FOREST) });
    cur.page.drawRectangle({ x: barX + barW * 0.85, y: cur.y - 17, width: 1, height: 10, color: colour(NAVY) });
    const pillCol = session ? 6 : 6;
    if (!session) {
      const scoreText = score == null ? 'n/c' : String(Math.round(score));
      const sw = cur.fonts.displayBold.widthOfTextAtSize(scoreText, 11);
      cur.page.drawText(scoreText, { x: colX(5) + cols[5] - 6 - sw, y: cur.y - 16, size: 11, font: cur.fonts.displayBold, color: colour(CARBON) });
    }
    const pillW = Math.min(cols[pillCol] - 8, cur.fonts.bodyBold.widthOfTextAtSize(pill, 8) + 10);
    cur.page.drawRectangle({ x: colX(pillCol) + 4, y: cur.y - 17, width: pillW, height: 13, color: colour(pillFill(pill)) });
    cur.page.drawText(pill, { x: colX(pillCol) + 8, y: cur.y - 14, size: 8, font: cur.fonts.bodyBold, color: colour(pillInk(pill)) });
    cur.page.drawLine({ start: { x: MARGIN, y: cur.y - rowH }, end: { x: MARGIN + CONTENT_W, y: cur.y - rowH }, thickness: 0.3, color: colour(RULE) });
    cur.y -= rowH;
  });
  cur.y -= 8;
}

function drawPlainTable(cur: Cursor, block: Extract<ReportBlock, { type: 'table' }>) {
  const cols = block.headers.length || 1;
  const widths = cols > 5
    ? [CONTENT_W * 0.16, ...Array.from({ length: cols - 1 }, () => (CONTENT_W * 0.84) / (cols - 1))]
    : block.headers[1] === 'Focus'
      ? [CONTENT_W * 0.22, CONTENT_W * 0.40, CONTENT_W * 0.16, CONTENT_W * 0.22]
      : Array.from({ length: cols }, () => CONTENT_W / cols);
  const colX = (i: number) => MARGIN + widths.slice(0, i).reduce((a, b) => a + b, 0);
  const numeric = (i: number) => i > 0 && !/focus|player|session|when|length|measure|stuck/i.test(block.headers[i] ?? '');
  const headerLines = Math.max(1, ...block.headers.map((h, i) => Math.min(2, wrap(h, cur.fonts.bodyBold, 8, widths[i] - 8).length)));
  const headerH = headerLines === 1 ? 20 : 32;
  const drawHead = () => {
    cur.page.drawRectangle({ x: MARGIN, y: cur.y - headerH, width: CONTENT_W, height: headerH, color: colour(NAVY) });
    block.headers.forEach((h, i) => {
      const lines = wrap(h, cur.fonts.bodyBold, 8, widths[i] - 8);
      lines.slice(0, 2).forEach((line, li) => {
        const tw = cur.fonts.bodyBold.widthOfTextAtSize(line, 8);
        cur.page.drawText(line, { x: numeric(i) ? colX(i) + widths[i] - 6 - tw : colX(i) + 4, y: cur.y - 13 - li * 11, size: 8, font: cur.fonts.bodyBold, color: colour(IVORY) });
      });
    });
    cur.y -= headerH;
  };
  const approxH = headerH + block.rows.length * 22 + 8;
  if (approxH < PAGE.h - 120 && cur.y - approxH < FOOTER) cur.ensure(approxH);
  cur.ensure(headerH + 18);
  drawHead();
  block.rows.forEach((row, ri) => {
    const wrapped = row.map((cell, i) => wrap(cell, cur.fonts.body, 10, widths[i] - 8));
    const lines = Math.max(1, ...wrapped.map((w) => w.length));
    const rowH = Math.max(20, lines * 13 + 6);
    const pageBefore = cur.pageIndex;
    cur.ensure(rowH + 4);
    if (cur.pageIndex !== pageBefore) drawHead();
    cur.page.drawRectangle({ x: MARGIN, y: cur.y - rowH, width: CONTENT_W, height: rowH, color: colour(ri % 2 === 0 ? WHITE : ZEBRA) });
    wrapped.forEach((cellLines, i) => {
      const header = block.headers[i] ?? '';
      if (/stuck/i.test(header)) {
        const stuck = /yes/i.test(row[i] ?? '');
        const pill = stuck ? 'Stuck' : 'Not yet';
        const pillW = Math.min(widths[i] - 8, cur.fonts.bodyBold.widthOfTextAtSize(pill, 8) + 10);
        cur.page.drawRectangle({ x: colX(i) + 4, y: cur.y - 17, width: pillW, height: 13, color: colour(pillFill(pill)) });
        cur.page.drawText(pill, { x: colX(i) + 8, y: cur.y - 14, size: 8, font: cur.fonts.bodyBold, color: colour(pillInk(pill)) });
        return;
      }
      if (/^mark$/i.test(header)) {
        const score = scoreOf(row[i] ?? '');
        if (score != null) {
          const barW = Math.max(24, widths[i] - 36);
          cur.page.drawRectangle({ x: colX(i) + 4, y: cur.y - 14, width: barW, height: 6, color: colour(RULE) });
          cur.page.drawRectangle({ x: colX(i) + 4, y: cur.y - 14, width: Math.max(2, (Math.min(100, score) / 100) * barW), height: 6, color: colour(FOREST) });
        }
      }
      cellLines.forEach((text, li) => {
        const tw = cur.fonts.body.widthOfTextAtSize(text, 10);
        cur.page.drawText(text, { x: numeric(i) ? colX(i) + widths[i] - 6 - tw : colX(i) + 4, y: cur.y - 15 - li * 13, size: 10, font: cur.fonts.body, color: colour(CARBON) });
      });
    });
    cur.page.drawLine({ start: { x: MARGIN, y: cur.y - rowH }, end: { x: MARGIN + CONTENT_W, y: cur.y - rowH }, thickness: 0.3, color: colour(RULE) });
    cur.y -= rowH;
  });
  cur.y -= 8;
}

function withHowKnown(title: string, lines: string[], kind: string): string[] {
  const copy = lines.map((line) => line.replace(/^How to check it worked:/i, "How you'll know it worked:"));
  if (!/^(One Fix|One action|Plan for next session)$/i.test(title)) return copy;
  if (copy.some((line) => /how you.?ll know it worked/i.test(line))) return copy;
  if (kind === 'net-lab') return [...copy, "How you'll know it worked: the next session shows more balls of that length played with the same shot."];
  if (!/^(analysis|progress|session-progress)$/.test(kind)) return copy;
  return [...copy, "How you'll know it worked: the next counted reading for this point sits closer to the target, against earlier balls of the same kind."];
}

function calloutHeight(cur: Cursor, title: string, lines: string[], width: number, leadSize: number, restLead = 14) {
  const leadLines = wrap(lines[0] ?? title, cur.fonts.displayBold, leadSize, width - 32);
  const rest = lines.slice(1).flatMap((line) => wrap(line, cur.fonts.body, BODY, width - 32));
  return { leadLines, rest, h: 26 + leadLines.length * (leadSize + 2) + rest.length * restLead + 10 };
}

function paintCallout(cur: Cursor, title: string, lines: string[], x: number, width: number, top: number, h: number, leadSize: number, restLead = 14) {
  const { leadLines, rest } = calloutHeight(cur, title, lines, width, leadSize, restLead);
  cur.page.drawRectangle({ x, y: top - h, width, height: h, color: colour(FOREST) });
  cur.page.drawRectangle({ x, y: top - h, width: 4, height: h, color: colour(LIME) });
  drawTracked(cur.page, title, x + 16, top - 16, cur.fonts.bodyBold, 8, colour(IVORY), 0.7);
  leadLines.forEach((line, i) => {
    cur.page.drawText(line, { x: x + 16, y: top - 34 - i * (leadSize + 2), size: leadSize, font: cur.fonts.displayBold, color: colour(IVORY) });
  });
  rest.forEach((line, i) => {
    cur.page.drawText(line, { x: x + 16, y: top - 34 - leadLines.length * (leadSize + 2) - i * restLead, size: BODY, font: cur.fonts.body, color: colour(IVORY) });
  });
}

function drawCallout(cur: Cursor, title: string, lines: string[]) {
  const room = cur.y - FOOTER;
  let leadSize = 20;
  if (calloutHeight(cur, title, lines, CONTENT_W, 20).h + 8 > room && room > 56) leadSize = 16;
  if (calloutHeight(cur, title, lines, CONTENT_W, leadSize).h + 8 > room && room > 52) leadSize = 14;
  const { h } = calloutHeight(cur, title, lines, CONTENT_W, leadSize);
  cur.ensure(h + 4, 40);
  paintCallout(cur, title, lines, MARGIN, CONTENT_W, cur.y, h, leadSize);
  cur.y -= h + 8;
}

function drawCalloutPair(cur: Cursor, leftTitle: string, leftLines: string[], rightTitle: string, rightLines: string[], fill = false, leadSize = 16, restLead = 14) {
  const gap = 8;
  const colW = (CONTENT_W - gap) / 2;
  const left = calloutHeight(cur, leftTitle, leftLines, colW, leadSize, restLead);
  const right = calloutHeight(cur, rightTitle, rightLines, colW, leadSize, restLead);
  let h = Math.max(left.h, right.h);
  if (fill && cur.y - FOOTER > h + 16) h = Math.max(h, Math.min(h + 20, cur.y - FOOTER - 12));
  cur.ensure(h + 4);
  const top = cur.y;
  paintCallout(cur, leftTitle, leftLines, MARGIN, colW, top, h, leadSize, restLead);
  paintCallout(cur, rightTitle, rightLines, MARGIN + colW + gap, colW, top, h, leadSize, restLead);
  cur.y = top - h - 8;
}

function drawEmptyPair(cur: Cursor, leftTitle: string, leftText: string, rightTitle: string, rightText: string) {
  const gap = 12;
  const colW = (CONTENT_W - gap) / 2;
  const leftLines = wrap(leftText, cur.fonts.body, BODY, colW - 28);
  const rightLines = wrap(rightText, cur.fonts.body, BODY, colW - 28);
  const room = cur.y - FOOTER;
  const h = Math.max(48, 28 + Math.max(leftLines.length, rightLines.length) * LEAD);
  cur.ensure(24 + h);
  cur.y -= 4;
  drawTracked(cur.page, leftTitle, MARGIN, cur.y - 10, cur.fonts.bodyBold, 8, colour(FOREST), 0.8);
  drawTracked(cur.page, rightTitle, MARGIN + colW + gap, cur.y - 10, cur.fonts.bodyBold, 8, colour(FOREST), 0.8);
  cur.y -= 20;
  const top = cur.y;
  const drawCard = (lines: string[], x: number) => {
    cur.page.drawRectangle({ x, y: top - h, width: colW, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
    cur.page.drawRectangle({ x, y: top - h, width: 4, height: h, color: colour(FOREST) });
    drawTracked(cur.page, 'What is needed', x + 14, top - 16, cur.fonts.bodyBold, 8, colour(FOREST), 0.7);
    lines.forEach((line, i) => {
      cur.page.drawText(line, { x: x + 14, y: top - 34 - i * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
    });
  };
  drawCard(leftLines, MARGIN);
  drawCard(rightLines, MARGIN + colW + gap);
  cur.y = top - h - 10;
}

function unlockSteps(kind: string): string[] {
  if (kind === 'net-lab') return ['Open a saved Net Lab session.', 'Record line and length for each ball.', 'Download the report from that session.'];
  if (kind === 'squad') return ['Add the booked players to the squad.', 'Film one analysed ball for each player.', 'The squad table fills from those Marks.'];
  if (kind === 'parent') return ['The first analysed clip unlocks the Mark.', 'Later sessions show progress against that start.', 'Download the Wellness summary from My Routine. Notes are never printed.'];
  if (kind === 'progress' || kind === 'session-progress') return ['Film three balls side-on to unlock this.', 'Keep the whole body in frame, in good light.', 'Marks appear after each analysed clip.'];
  return ['Film three balls side-on to unlock this.', 'Keep the whole body in frame, in good light.', 'The One Fix appears once a ball is marked.'];
}

function showCards(kind: string): Array<{ title: string; text: string }> {
  if (kind === 'net-lab') return [
    { title: 'Pitch map', text: 'Each saved delivery sits in its line and length zone.' },
    { title: 'Length outcomes', text: 'Balls, runs and wickets by length.' },
    { title: 'Release speed estimate', text: 'Shown only when ball tracking was recorded.' },
  ];
  if (kind === 'squad') return [
    { title: 'Squad table', text: 'Each player with sessions, Mark and the current focus.' },
    { title: 'Recent Marks', text: 'A short sparkline from that player\'s own sessions.' },
    { title: 'Needs you this week', text: 'A flag when a junior or a low Mark needs a look.' },
  ];
  if (kind === 'parent') return [
    { title: 'Latest Mark', text: 'Your child\'s latest Mark, compared only with their own start.' },
    { title: 'Progress in plain words', text: 'Wins and the one thing being worked on, with no jargon.' },
    { title: 'One home action', text: 'One thing to do this week after the next session.' },
  ];
  if (kind === 'session-progress') return [
    { title: 'Best and worst ball', text: 'The highest and lowest Marks from this session.' },
    { title: 'Session averages', text: 'Counted measures from this session against last session.' },
    { title: 'Plan for next session', text: 'The one focus to take into the next session.' },
  ];
  if (kind === 'progress') return [
    { title: 'Mark over time', text: 'Your own Marks, with the on-target band at 85.' },
    { title: 'Skill trends', text: 'Each counted measure against earlier balls.' },
    { title: 'Session scorecard', text: 'Session Marks, spread and balls.' },
  ];
  return [
    { title: 'Phase stills', text: 'Stance, bat-lift and contact from this clip.' },
    { title: 'Measures', text: 'Counted readings, with n/c when a point could not be read.' },
    { title: 'One Fix', text: 'The one point to work on, and how you will know it worked.' },
  ];
}

function drawEmptyPreview(cur: Cursor, kind: string, x: number, y: number, w: number, h: number, title = '') {
  if (h < 14 || w < 40) return;
  const label = title.toLowerCase();
  if (kind === 'net-lab' && /speed/.test(label)) {
    cur.page.drawRectangle({ x, y: y + h * 0.42, width: w, height: 6, color: colour(RULE) });
    cur.page.drawText('km/h', { x, y: y + 4, size: 8, font: cur.fonts.body, color: colour(MUTED) });
    return;
  }
  if (kind === 'net-lab' && /outcome|length/.test(label)) {
    for (let i = 0; i < 3; i += 1) {
      cur.page.drawRectangle({ x, y: y + h - 10 - i * 12, width: w, height: 8, color: colour(i % 2 ? ZEBRA : RULE) });
    }
    return;
  }
  if (kind === 'net-lab') {
    const shades = ['#d7e4d0', '#f4f7f0', '#e4eedc', '#cfdcc8'];
    shades.forEach((shade, i) => {
      cur.page.drawRectangle({ x, y: y + (i * h) / 4, width: w, height: h / 4, color: colour(shade) });
    });
    cur.page.drawRectangle({ x, y, width: w, height: h, borderColor: colour(FOREST), borderWidth: 0.8 });
    return;
  }
  if (kind === 'squad' && /recent|spark/.test(label)) {
    cur.page.drawLine({ start: { x: x + 4, y: y + h * 0.45 }, end: { x: x + w - 4, y: y + h * 0.45 }, thickness: 0.8, color: colour(RULE) });
    cur.page.drawText('No Marks yet', { x: x + 4, y: y + 4, size: 8, font: cur.fonts.body, color: colour(MUTED) });
    return;
  }
  const barH = Math.min(8, Math.max(4, h * 0.28));
  const barY = y + Math.max(2, h * 0.38);
  cur.page.drawRectangle({ x, y: barY, width: w, height: barH, color: colour(RULE) });
  cur.page.drawRectangle({ x: x + w * 0.85, y: barY, width: w * 0.15, height: barH, color: colour(BAND) });
  cur.page.drawRectangle({ x: x + w * 0.85, y: barY - 2, width: 1, height: barH + 4, color: colour(NAVY) });
  if (h >= 22) cur.page.drawText('85', { x: x + w * 0.85 - 6, y: y + 4, size: 8, font: cur.fonts.body, color: colour(MUTED) });
}

function drawShowRow(cur: Cursor, kind: string, fill = false) {
  const items = showCards(kind);
  const gap = 8;
  const colW = (CONTENT_W - gap * 2) / 3;
  const room = cur.y - FOOTER;
  const compact = !fill && room < 108;
  let h = fill ? Math.min(180, Math.max(128, room - 28)) : compact ? 56 : 72;
  if (h + 28 > room - 4) h = Math.max(48, Math.floor(room - 32));
  if (h < 48 || room < 52) return;
  if (cur.y - (h + 28) <= FOOTER) cur.ensure(h + 28);
  cur.heading('What this report will show');
  const top = cur.y;
  items.forEach((item, i) => {
    const x = MARGIN + i * (colW + gap);
    cur.page.drawRectangle({ x, y: top - h, width: colW, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
    cur.page.drawRectangle({ x, y: top - h, width: 4, height: h, color: colour(FOREST) });
    const titleSize = compact || h < 68 ? 12 : 16;
    wrap(item.title, cur.fonts.displayBold, titleSize, colW - 24).slice(0, 2).forEach((line, li) => {
      cur.page.drawText(line, { x: x + 14, y: top - 22 - li * (titleSize + 2), size: titleSize, font: cur.fonts.displayBold, color: colour(FOREST) });
    });
    if (!compact && h >= 68) {
      const textLines = wrap(item.text, cur.fonts.body, BODY, colW - 24).slice(0, 3);
      textLines.forEach((line, li) => {
        cur.page.drawText(line, { x: x + 14, y: top - 52 - li * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
      });
      const textBottom = 52 + textLines.length * LEAD;
      const previewH = Math.min(40, h - textBottom - 16);
      if (previewH >= 16) drawEmptyPreview(cur, kind, x + 14, top - h + 14, colW - 28, previewH, item.title);
    } else {
      const previewH = Math.min(22, h - 36);
      if (previewH >= 14) drawEmptyPreview(cur, kind, x + 14, top - h + 10, colW - 28, previewH, item.title);
    }
  });
  cur.y = top - h - 12;
}

function drawCompactShow(cur: Cursor, kind: string) {
  const items = showCards(kind);
  const gap = 8;
  const colW = (CONTENT_W - gap * 2) / 3;
  const room = cur.y - FOOTER;
  if (room < 36) return;
  const h = Math.min(52, room - 4);
  const top = cur.y;
  items.forEach((item, i) => {
    const x = MARGIN + i * (colW + gap);
    cur.page.drawRectangle({ x, y: top - h, width: colW, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
    cur.page.drawRectangle({ x, y: top - h, width: 4, height: h, color: colour(FOREST) });
    cur.page.drawText(item.title, { x: x + 12, y: top - 16, size: 11, font: cur.fonts.displayBold, color: colour(FOREST) });
    const previewH = Math.max(14, h - 28);
    drawEmptyPreview(cur, kind, x + 12, top - h + 8, colW - 24, previewH, item.title);
  });
  cur.y = top - h - 6;
}

function drawUnlockRow(cur: Cursor, kind: string, fill = false, reserve = 0) {
  const steps = unlockSteps(kind);
  const gap = 8;
  const colW = (CONTENT_W - gap * 2) / 3;
  const room = cur.y - FOOTER;
  const keep = reserve > 0 ? Math.min(reserve, Math.max(0, room - 84)) : 0;
  const compact = !fill && (room < 124 || reserve > 0);
  let h = compact ? 56 : fill ? Math.max(80, Math.min(120, room - keep - 32)) : 88;
  if (h + 28 > room - keep - 4) h = Math.max(52, Math.floor(room - keep - 32));
  if (h < 52) return;
  if (cur.y - (h + 28) <= FOOTER) cur.ensure(h + 28);
  cur.heading('How this unlocks');
  const top = cur.y;
  steps.forEach((step, i) => {
    const x = MARGIN + i * (colW + gap);
    cur.page.drawRectangle({ x, y: top - h, width: colW, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
    cur.page.drawRectangle({ x, y: top - 3, width: colW, height: 3, color: colour(LIME) });
    drawTracked(cur.page, `Step ${i + 1}`, x + 12, top - 20, cur.fonts.bodyBold, 8, colour(FOREST), 0.7);
    wrap(step, cur.fonts.body, BODY, colW - 24).forEach((line, li) => {
      cur.page.drawText(line, { x: x + 12, y: top - 40 - li * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
    });
    if (h >= 80) {
      cur.page.drawText('No invented readings.', { x: x + 12, y: top - h + 16, size: 8, font: cur.fonts.body, color: colour(MUTED) });
    }
    if (h >= 120) drawEmptyPreview(cur, kind, x + 12, top - h + 32, colW - 24, 28);
  });
  cur.y = top - h - 12;
}

function drawShortEmpty(cur: Cursor, needed: string, actionTitle: string, action: string, kind: string) {
  const gap = 12;
  const colW = (CONTENT_W - gap) / 2;
  const unlock = unlockSteps(kind)[0];
  const needLines = wrap(`${needed} ${unlock}`, cur.fonts.body, BODY, colW - 28);
  const actionLines = wrap(action, cur.fonts.displayBold, 16, colW - 28);
  const known = /^(analysis|progress|session-progress)$/.test(kind)
    ? wrap("How you'll know it worked: the next counted reading sits closer to the target, against earlier balls of the same kind.", cur.fonts.body, BODY, colW - 28)
    : wrap(kind === 'parent' ? 'Download the Wellness summary from My Routine. Notes are never printed.' : kind === 'squad' ? 'Junior stills stay inside the club.' : 'Only saved deliveries from this session are shown.', cur.fonts.body, BODY, colW - 28);
  const room = cur.y - FOOTER;
  const knownBlock = 20 + known.length * LEAD;
  const actionBlock = 50 + actionLines.length * 20 + knownBlock;
  const h = Math.max(156, Math.min(196, Math.max(actionBlock, Math.floor(room * 0.38))));
  cur.ensure(h + 8);
  const top = cur.y;
  cur.page.drawRectangle({ x: MARGIN, y: top - h, width: colW, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
  cur.page.drawRectangle({ x: MARGIN, y: top - h, width: 4, height: h, color: colour(FOREST) });
  drawTracked(cur.page, 'What is needed', MARGIN + 14, top - 18, cur.fonts.bodyBold, 8, colour(FOREST), 0.7);
  needLines.forEach((line, i) => {
    cur.page.drawText(line, { x: MARGIN + 14, y: top - 42 - i * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
  });
  drawEmptyPreview(cur, kind, MARGIN + 14, top - h + 18, colW - 28, 36);
  const ax = MARGIN + colW + gap;
  cur.page.drawRectangle({ x: ax, y: top - h, width: colW, height: h, color: colour(FOREST) });
  cur.page.drawRectangle({ x: ax, y: top - h, width: 4, height: h, color: colour(LIME) });
  drawTracked(cur.page, actionTitle, ax + 14, top - 18, cur.fonts.bodyBold, 8, colour(IVORY), 0.7);
  actionLines.forEach((line, i) => {
    cur.page.drawText(line, { x: ax + 14, y: top - 42 - i * 20, size: 16, font: cur.fonts.displayBold, color: colour(IVORY) });
  });
  known.forEach((line, i) => {
    cur.page.drawText(line, { x: ax + 14, y: top - h + 16 + (known.length - 1 - i) * LEAD, size: BODY, font: cur.fonts.body, color: colour(IVORY) });
  });
  cur.y = top - h - 12;
  drawUnlockRow(cur, kind, false, 168);
  drawShowRow(cur, kind, true);
}

function drawCompactUnlock(cur: Cursor, kind: string) {
  const text = unlockSteps(kind)[0];
  const lines = wrap(text, cur.fonts.body, BODY, CONTENT_W - 36);
  const room = cur.y - FOOTER;
  const h = Math.min(Math.max(40, 26 + lines.length * 13), Math.max(0, room - 4));
  if (h < 30 || room < 34) return;
  const tight = h < 40;
  cur.page.drawRectangle({ x: MARGIN, y: cur.y - h, width: CONTENT_W, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
  cur.page.drawRectangle({ x: MARGIN, y: cur.y - h, width: 4, height: h, color: colour(FOREST) });
  cur.page.drawRectangle({ x: MARGIN, y: cur.y - 3, width: CONTENT_W, height: 3, color: colour(LIME) });
  drawTracked(cur.page, 'How this unlocks', MARGIN + 16, cur.y - (tight ? 14 : 16), cur.fonts.bodyBold, 8, colour(FOREST), 0.7);
  lines.forEach((line, i) => {
    cur.page.drawText(line, { x: MARGIN + 16, y: cur.y - (tight ? 28 : 34) - i * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
  });
  cur.y -= h + 8;
}

function milestoneParts(text: string): { label: string; value: string } {
  const clean = plainReportText(text).replace(/\.$/, '');
  const split = /^([^:]+):\s*(.+)$/.exec(clean);
  if (!split) return { label: 'Milestone', value: clean };
  return { label: split[1], value: split[2] };
}

function drawEmptyCard(cur: Cursor, text: string, compact = false) {
  const lines = wrap(text, cur.fonts.body, BODY, CONTENT_W - 36);
  const h = Math.max(compact ? 44 : 52, (compact ? 26 : 32) + lines.length * LEAD);
  cur.ensure(h + 8);
  cur.page.drawRectangle({ x: MARGIN, y: cur.y - h, width: CONTENT_W, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
  cur.page.drawRectangle({ x: MARGIN, y: cur.y - h, width: 4, height: h, color: colour(FOREST) });
  drawTracked(cur.page, 'What is needed', MARGIN + 16, cur.y - 18, cur.fonts.bodyBold, 8, colour(FOREST), 0.7);
  lines.forEach((line, i) => {
    cur.page.drawText(line, { x: MARGIN + 16, y: cur.y - 38 - i * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
  });
  cur.y -= h + 10;
}

async function drawStill(cur: Cursor, still: ReportStill, x: number, top: number, w: number, h: number) {
  if (!still.jpeg) return;
  const img = await cur.doc.embedJpg(still.jpeg);
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  cur.page.drawRectangle({ x, y: top - h, width: w, height: h, color: colour(NAVY) });
  cur.page.pushOperators(pushGraphicsState(), rectangle(x, top - h, w, h), clip(), endPath());
  cur.page.drawImage(img, { x: x + (w - dw) / 2, y: top - h + (h - dh) / 2, width: dw, height: dh });
  cur.page.pushOperators(popGraphicsState());
  cur.page.drawRectangle({ x, y: top - 3, width: w, height: 3, color: colour(LIME) });
  if (still.measure) {
    const label = plainReportText(still.measure);
    const tw = cur.fonts.bodyBold.widthOfTextAtSize(label, 8) + 10;
    cur.page.drawRectangle({ x: x + 6, y: top - h + 6, width: tw, height: 14, color: colour(NAVY) });
    cur.page.drawText(label, { x: x + 11, y: top - h + 10, size: 8, font: cur.fonts.bodyBold, color: colour(IVORY) });
  }
}

async function drawFilmstrip(cur: Cursor, items: ReportStill[], empty: string, opts?: { reserve?: number; fill?: boolean; compact?: boolean }) {
  const usable = items.filter((s) => s.jpeg);
  if (!usable.length) {
    drawEmptyCard(cur, empty);
    return;
  }
  const gap = 8;
  const perRow = Math.min(3, usable.length);
  const slot = (CONTENT_W - gap * (perRow - 1)) / perRow;
  const rows = Math.ceil(usable.length / perRow);
  const reserve = opts?.reserve ?? 0;
  const room = Math.max(80, cur.y - FOOTER - reserve);
  let frameH = usable.length === 1 ? 168
    : usable.length === 2 ? 108
    : usable.length > 6 ? 64
    : usable.length > 4 ? 84
    : 76;
  if (opts?.fill || reserve > 0) {
    const caption = 36;
    const cap = opts?.compact
      ? (usable.length > 6 ? 78 : 118)
      : usable.length === 1 ? 320
      : usable.length === 2 ? (reserve > 280 ? 156 : 368)
      : usable.length > 6 ? 96
      : 232;
    frameH = Math.max(frameH, Math.min(cap, Math.floor((room - rows * caption) / rows)));
  }
  if (rows * (frameH + 36) > room) {
    frameH = Math.max(usable.length === 2 ? 108 : 64, Math.floor((room - rows * 36) / rows));
  }
  for (let start = 0; start < usable.length; start += perRow) {
    const row = usable.slice(start, start + perRow);
    cur.ensure(frameH + 36);
    const top = cur.y;
    for (let i = 0; i < row.length; i += 1) {
      const x = MARGIN + i * (slot + gap);
      await drawStill(cur, row[i], x, top, slot, frameH);
      cur.page.drawText(plainReportText(row[i].label), { x, y: top - frameH - 14, size: 10, font: cur.fonts.bodyBold, color: colour(CARBON) });
      const cap = [row[i].time, row[i].caption].filter(Boolean).join('  ');
      wrap(cap, cur.fonts.body, 8, slot).slice(0, 2).forEach((line, li) => {
        cur.page.drawText(line, { x, y: top - frameH - 26 - li * 10, size: 8, font: cur.fonts.body, color: colour(MUTED) });
      });
    }
    cur.y -= frameH + 36;
  }
}

function drawSquadRows(cur: Cursor, block: Extract<ReportBlock, { type: 'table' }>, sparks: number[][]) {
  const cols = [CONTENT_W * 0.19, CONTENT_W * 0.16, CONTENT_W * 0.10, CONTENT_W * 0.08, CONTENT_W * 0.09, CONTENT_W * 0.18, CONTENT_W * 0.20];
  const headers = ['Player', 'Recent Marks', 'Sessions', 'Mark', 'Change', 'Focus', 'This week'];
  const colX = (i: number) => MARGIN + cols.slice(0, i).reduce((a, b) => a + b, 0);
  cur.ensure(22);
  cur.page.drawRectangle({ x: MARGIN, y: cur.y - 20, width: CONTENT_W, height: 20, color: colour(NAVY) });
  headers.forEach((h, i) => {
    const right = i === 2 || i === 3 || i === 4;
    if (right) {
      const tw = trackedWidth(h, cur.fonts.bodyBold, 8, 0.2);
      drawTracked(cur.page, h, colX(i) + cols[i] - 6 - tw, cur.y - 13, cur.fonts.bodyBold, 8, colour(IVORY), 0.2);
    } else drawTracked(cur.page, h, colX(i) + 4, cur.y - 13, cur.fonts.bodyBold, 8, colour(IVORY), 0.2);
  });
  cur.y -= 20;
  block.rows.forEach((row, ri) => {
    const focusLines = wrap(row[4] ?? '', cur.fonts.body, 10, cols[5] - 8);
    const rowH = Math.max(32, 12 + focusLines.length * 13);
    cur.ensure(rowH);
    cur.page.drawRectangle({ x: MARGIN, y: cur.y - rowH, width: CONTENT_W, height: rowH, color: colour(ri % 2 === 0 ? WHITE : ZEBRA) });
    const nameLines = wrap(row[0] ?? '', cur.fonts.bodyBold, 10, cols[0] - 8).slice(0, 2);
    nameLines.forEach((line, li) => {
      cur.page.drawText(line, { x: colX(0) + 4, y: cur.y - 18 - li * 13, size: 10, font: cur.fonts.bodyBold, color: colour(CARBON) });
    });
    const series = sparks[ri] ?? [];
    const sx = colX(1) + 6;
    const sw = cols[1] - 14;
    const sy = cur.y - rowH / 2 - 8;
    if (series.length >= 2) {
      const lo = Math.min(...series);
      const hi = Math.max(...series);
      const pad = Math.max(2, (hi - lo) * 0.25);
      const range = { min: lo - pad, max: hi + pad };
      const span = Math.max(1, range.max - range.min);
      series.forEach((v, si) => {
        const px = sx + (si / (series.length - 1)) * sw;
        const py = sy + ((v - range.min) / span) * 24;
        if (si) {
          const prev = series[si - 1];
          cur.page.drawLine({
            start: { x: sx + ((si - 1) / (series.length - 1)) * sw, y: sy + ((prev - range.min) / span) * 24 },
            end: { x: px, y: py },
            thickness: 1.4,
            color: colour(FOREST),
          });
        }
        cur.page.drawCircle({ x: px, y: py, size: 1.8, color: colour(NAVY) });
      });
    } else {
      cur.page.drawText('No trend yet', { x: sx, y: cur.y - 16, size: 8, font: cur.fonts.body, color: colour(MUTED) });
    }
    [row[1], row[2], row[3]].forEach((cell, i) => {
      const text = plainReportText(cell ?? '');
      const tw = cur.fonts.body.widthOfTextAtSize(text, 10);
      cur.page.drawText(text, { x: colX(i + 2) + cols[i + 2] - 6 - tw, y: cur.y - 18, size: 10, font: cur.fonts.body, color: colour(CARBON) });
    });
    focusLines.slice(0, 2).forEach((line, li) => {
      cur.page.drawText(line, { x: colX(5) + 4, y: cur.y - 16 - li * 13, size: 10, font: cur.fonts.body, color: colour(CARBON) });
    });
    const needs = /Hidden|No clips|slipping/i.test(row.join(' ')) || (scoreOf(row[2] ?? '') != null && (scoreOf(row[2] ?? '') as number) < 70);
    if (needs) {
      const label = 'Needs you this week';
      const tw = Math.min(cols[6] - 8, cur.fonts.bodyBold.widthOfTextAtSize(label, 8) + 10);
      cur.page.drawRectangle({ x: colX(6) + 4, y: cur.y - 19, width: tw, height: 13, color: colour(NAVY) });
      cur.page.drawText(label, { x: colX(6) + 8, y: cur.y - 16, size: 8, font: cur.fonts.bodyBold, color: colour(IVORY) });
    }
    cur.page.drawLine({ start: { x: MARGIN, y: cur.y - rowH }, end: { x: MARGIN + CONTENT_W, y: cur.y - rowH }, thickness: 0.3, color: colour(RULE) });
    cur.y -= rowH;
  });
  cur.y -= 8;
}

function drawParentIntro(cur: Cursor, effort: string, focusLines: string[]) {
  const gap = 12;
  const colW = (CONTENT_W - gap) / 2;
  const leftLines = wrap(effort, cur.fonts.body, BODY, colW - 28);
  const rightLines = focusLines.flatMap((line) => wrap(line, cur.fonts.body, BODY, colW - 28));
  const h = Math.max(80, 40 + Math.max(leftLines.length, rightLines.length) * LEAD);
  cur.ensure(h + 8);
  const top = cur.y;
  const card = (title: string, lines: string[], x: number) => {
    cur.page.drawRectangle({ x, y: top - h, width: colW, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
    cur.page.drawRectangle({ x, y: top - h, width: 4, height: h, color: colour(FOREST) });
    drawTracked(cur.page, title, x + 14, top - 18, cur.fonts.bodyBold, 8, colour(FOREST), 0.7);
    lines.forEach((line, i) => {
      cur.page.drawText(line, { x: x + 14, y: top - 40 - i * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
    });
  };
  card('Effort and attendance', leftLines, MARGIN);
  card('The one thing being worked on', rightLines, MARGIN + colW + gap);
  cur.y = top - h - 12;
}

function drawParentBar(cur: Cursor, marks: number[]) {
  if (!marks.length) return;
  const latest = marks[marks.length - 1];
  const first = marks[0];
  cur.ensure(76);
  const gap = 8;
  const chipW = (CONTENT_W - gap * (marks.length - 1)) / Math.max(1, marks.length);
  marks.forEach((mark, i) => {
    const x = MARGIN + i * (chipW + gap);
    cur.page.drawRectangle({ x, y: cur.y - 26, width: chipW, height: 26, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.6 });
    cur.page.drawText(i === 0 ? 'Start' : i === marks.length - 1 ? 'Latest' : `Session ${i + 1}`, { x: x + 8, y: cur.y - 10, size: 8, font: cur.fonts.body, color: colour(MUTED) });
    cur.page.drawText(String(mark), { x: x + 8, y: cur.y - 22, size: 14, font: cur.fonts.displayBold, color: colour(NAVY) });
  });
  cur.y -= 32;
  const x = MARGIN;
  const y = cur.y - 32;
  cur.page.drawRectangle({ x, y, width: CONTENT_W, height: 22, color: colour(RULE) });
  cur.page.drawRectangle({ x, y, width: Math.max(4, (latest / 100) * CONTENT_W), height: 22, color: colour(FOREST) });
  cur.page.drawRectangle({ x: x + CONTENT_W * 0.85, y: y - 4, width: 1.4, height: 30, color: colour(NAVY) });
  cur.page.drawText('0', { x, y: y - 14, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.page.drawText('85 on target', { x: x + CONTENT_W * 0.85 - 18, y: y - 14, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.page.drawText('100', { x: x + CONTENT_W - 16, y: y - 14, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.y -= 44;
  cur.para(latest >= first ? `Latest Mark ${latest}, up from ${first} at the start.` : `Latest Mark ${latest}. The start was ${first}.`);
}

async function drawBlock(cur: Cursor, block: ReportBlock, report: ReportDoc, opts?: { reserve?: number; fill?: boolean }) {
  if (block.type === 'break') {
    cur.page = cur.doc.addPage([PAGE.w, PAGE.h]);
    cur.pageIndex += 1;
    cur.y = PAGE.h;
    cur.laterHeader();
    return;
  }
  if (block.type === 'verdict' || block.type === 'stat') return;
  if (block.type === 'scale') {
    drawBullet(cur, block.mark, block.average, block.note, block.averageLabel ?? 'Own average');
    return;
  }
  if (block.type === 'worm') {
    if (report.kind === 'parent') {
      drawParentBar(cur, block.marks.filter((m): m is number => m != null));
      cur.muted(block.note);
      return;
    }
    const skillRoom = report.kind === 'progress' ? Math.min(168, Math.max(132, cur.y - FOOTER - 268)) : (block.marks.length <= 4 ? 140 : 128);
    drawWorm(cur, block.marks, block.rolling, block.bestIndex, block.latestIndex, skillRoom);
    cur.muted(block.note);
    return;
  }
  if (block.type === 'pitch') {
    drawPitch(cur, block);
    return;
  }
  if (block.type === 'skills') {
    const twoCol = block.series.length > 4;
    const gap = 16;
    const colW = twoCol ? (CONTENT_W - gap) / 2 : CONTENT_W;
    const paired = twoCol && block.series.length % 2 === 1 ? block.series.length - 1 : block.series.length;
    const rows = twoCol ? Math.ceil(paired / 2) + (paired < block.series.length ? 1 : 0) : block.series.length;
    const rowH = report.kind === 'progress' ? Math.min(72, Math.max(44, Math.floor((cur.y - FOOTER - 8) / rows))) : 44;
    const drawSeries = (series: (typeof block.series)[number], x: number, top: number, width = colW) => {
      const latest = [...series.scores].reverse().find((v) => v != null);
      cur.page.drawText(plainReportText(series.label), { x, y: top - 10, size: 10.5, font: cur.fonts.body, color: colour(CARBON) });
      const shown = latest == null ? 'n/c' : String(latest);
      const sw = cur.fonts.displayBold.widthOfTextAtSize(shown, 13);
      cur.page.drawText(shown, { x: x + width - sw, y: top - 12, size: 13, font: cur.fonts.displayBold, color: colour(FOREST) });
      const y = top - Math.max(28, rowH - 18);
      const h = 22;
      cur.page.drawRectangle({ x, y: y - 8, width, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.4 });
      const nums = series.scores.filter((v): v is number => v != null);
      const range = axisRange(nums);
      const span = Math.max(1, range.max - range.min);
      if (range.max >= 85) {
        const bandBot = y - 8 + ((Math.max(range.min, 85) - range.min) / span) * h;
        cur.page.drawRectangle({ x, y: bandBot, width, height: Math.max(0, y - 8 + h - bandBot), color: colour(BAND) });
      }
      let prev: { x: number; y: number } | null = null;
      series.scores.forEach((s, i) => {
        if (s == null) { prev = null; return; }
        const p = { x: x + 8 + (i / Math.max(1, series.scores.length - 1)) * (width - 16), y: y - 4 + ((s - range.min) / span) * (h - 8) };
        if (prev) cur.page.drawLine({ start: prev, end: p, thickness: 1.6, color: colour(FOREST) });
        const latestPoint = i === series.scores.length - 1 || (series.scores.slice(i + 1).every((v) => v == null) && s != null);
        cur.page.drawCircle({ x: p.x, y: p.y, size: latestPoint ? 3.2 : 2.2, color: colour(NAVY) });
        if (latestPoint) cur.page.drawCircle({ x: p.x, y: p.y, size: 5, borderColor: colour(LIME), borderWidth: 1.1 });
        prev = p;
      });
    };
    for (let r = 0; r < rows; r += 1) {
      cur.ensure(48);
      const top = cur.y;
      if (twoCol) {
        const lastAlone = paired < block.series.length && r === rows - 1;
        if (lastAlone) {
          drawSeries(block.series[block.series.length - 1], MARGIN, top, CONTENT_W);
        } else {
          const left = block.series[r * 2];
          const right = block.series[r * 2 + 1];
          if (left) drawSeries(left, MARGIN, top);
          if (right) drawSeries(right, MARGIN + colW + gap, top);
        }
      } else if (block.series[r]) {
        drawSeries(block.series[r], MARGIN, top, CONTENT_W);
      }
      cur.y -= rowH;
    }
    return;
  }
  if (block.type === 'heading') { cur.heading(block.text); return; }
  if (block.type === 'para') { cur.para(block.text); return; }
  if (block.type === 'empty') { drawEmptyCard(cur, block.text); return; }
  if (block.type === 'list') {
    if (report.kind === 'parent') {
      const gap = 8;
      const colW = (CONTENT_W - gap * (block.items.length - 1)) / Math.max(1, block.items.length);
      const lines = block.items.map((item) => wrap(item, cur.fonts.bodyBold, 11, colW - 24));
      const room = cur.y - FOOTER;
      const h = Math.max(76, Math.min(108, Math.max(32 + Math.max(...lines.map((l) => l.length)) * 16, Math.floor((room - 248) * 0.36))));
      cur.ensure(h + 8);
      const top = cur.y;
      block.items.forEach((_, i) => {
        const x = MARGIN + i * (colW + gap);
        cur.page.drawRectangle({ x, y: top - h, width: colW, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
        cur.page.drawRectangle({ x, y: top - h, width: 4, height: h, color: colour(FOREST) });
        lines[i].forEach((line, li) => {
          cur.page.drawText(line, { x: x + 14, y: top - 28 - li * 16, size: 11, font: li === 0 ? cur.fonts.bodyBold : cur.fonts.body, color: colour(CARBON) });
        });
      });
      cur.y = top - h - 10;
      return;
    }
    for (const item of block.items) cur.para(item);
    return;
  }
  if (block.type === 'bars') {
    const twoCol = report.kind === 'session-progress' && cur.y - FOOTER < block.items.length * 20 + 8 && cur.y - FOOTER > Math.ceil(block.items.length / 2) * 20 + 8;
    if (twoCol) {
      const gap = 16;
      const colW = (CONTENT_W - gap) / 2;
      const rows = Math.ceil(block.items.length / 2);
      for (let r = 0; r < rows; r += 1) {
        cur.ensure(24);
        for (let c = 0; c < 2; c += 1) {
          const item = block.items[r + c * rows];
          if (!item) continue;
          const x0 = MARGIN + c * (colW + gap);
          cur.page.drawText(plainReportText(item.label), { x: x0, y: cur.y - 12, size: 10, font: cur.fonts.body, color: colour(CARBON) });
          const barW = colW - 148;
          const x = x0 + 136;
          cur.page.drawRectangle({ x, y: cur.y - 16, width: barW, height: 8, color: colour(RULE) });
          cur.page.drawRectangle({ x, y: cur.y - 16, width: Math.max(2, (Math.min(100, item.value) / 100) * barW), height: 8, color: colour(FOREST) });
          cur.page.drawRectangle({ x: x + barW * 0.85, y: cur.y - 18, width: 1, height: 12, color: colour(NAVY) });
          cur.page.drawText(String(item.value), { x: x + barW + 6, y: cur.y - 14, size: 11, font: cur.fonts.displayBold, color: colour(CARBON) });
        }
        cur.y -= 20;
      }
      return;
    }
    const barStep = report.kind === 'squad' ? 16 : 20;
    cur.ensure(block.items.length * barStep + 8);
    for (const item of block.items) {
      cur.ensure(barStep);
      cur.page.drawText(plainReportText(item.label), { x: MARGIN, y: cur.y - 12, size: 10, font: cur.fonts.body, color: colour(CARBON) });
      const labelW = report.kind === 'squad' ? 132 : 168;
      const barW = CONTENT_W - labelW - 36;
      const x = MARGIN + labelW;
      cur.page.drawRectangle({ x, y: cur.y - 16, width: barW, height: 8, color: colour(RULE) });
      cur.page.drawRectangle({ x, y: cur.y - 16, width: Math.max(2, (Math.min(100, item.value) / 100) * barW), height: 8, color: colour(FOREST) });
      cur.page.drawRectangle({ x: x + barW * 0.85, y: cur.y - 18, width: 1, height: 12, color: colour(NAVY) });
      if (block.average != null) {
        const ax = x + Math.max(0, Math.min(100, block.average)) / 100 * barW;
        cur.page.drawRectangle({ x: ax - 1, y: cur.y - 19, width: 2, height: 14, color: colour(NAVY) });
      }
      const val = String(item.value);
      cur.page.drawText(val, { x: x + barW + 8, y: cur.y - 14, size: 12, font: cur.fonts.displayBold, color: colour(CARBON) });
      cur.y -= barStep;
    }
    return;
  }
  if (block.type === 'table') {
    if (report.kind === 'squad' && block.headers[0] === 'Player') drawSquadRows(cur, block, block.sparks ?? []);
    else drawScorecard(cur, block);
    return;
  }
  if (block.type === 'stills' || block.type === 'strip') {
    await drawFilmstrip(cur, block.items, block.empty, { ...opts, compact: block.type === 'strip' && block.items.filter((s) => s.jpeg).length > 6 });
    return;
  }
  if (block.type === 'pair') {
    if (!block.left.jpeg || !block.right.jpeg) {
      drawEmptyCard(cur, block.empty);
      return;
    }
    await drawFilmstrip(cur, [block.left, block.right], block.empty, { ...opts, fill: true, reserve: (opts?.reserve ?? 0) + 32 });
    cur.ensure(32);
    cur.para(block.caption);
  }
}

function frameHint(still: ReportBlock, top: number) {
  if (still.type === 'stills' && still.items.some((s) => s.jpeg)) return Math.min(520, Math.max(280, top - FOOTER - 40)) + 40;
  return 120;
}

function isCallout(text: string) {
  return /^(One Fix|One action|Drill and reps|Plan for next session|Next 4-week block)$/i.test(text);
}

async function drawAnalysisClose(cur: Cursor, still: ReportBlock, rest: ReportBlock[], report: ReportDoc) {
  const gap = 12;
  const leftW = CONTENT_W * 0.42;
  const rightW = CONTENT_W - leftW - gap;
  const actionAt = rest.findIndex((b) => b.type === 'heading' && /^One action$/i.test(b.text));
  const before = actionAt >= 0 ? rest.slice(0, actionAt) : rest;
  const actionBlocks = actionAt >= 0 ? rest.slice(actionAt) : [];
  const actionLines: string[] = [];
  for (const block of actionBlocks) {
    if (block.type === 'para' && !/Some measures were not counted/.test(block.text)) actionLines.push(block.text);
    if (block.type === 'list') actionLines.push(...block.items);
  }
  const actionCopy = withHowKnown('One action', actionLines.length ? actionLines : ['Next session: film three balls of the same kind and check the one focus.'], report.kind);
  const oneFixAt = report.blocks.findIndex((b) => b.type === 'heading' && /^One Fix$/i.test(b.text));
  const drillAt = report.blocks.findIndex((b) => b.type === 'heading' && /^Drill and reps$/i.test(b.text));
  const recovered: ReportBlock[] = [];
  if (oneFixAt >= 0) {
    recovered.push(report.blocks[oneFixAt]);
    for (let i = oneFixAt + 1; i < report.blocks.length && (report.blocks[i].type === 'para' || report.blocks[i].type === 'list'); i += 1) recovered.push(report.blocks[i]);
  }
  if (drillAt >= 0) {
    recovered.push(report.blocks[drillAt]);
    for (let i = drillAt + 1; i < report.blocks.length && (report.blocks[i].type === 'para' || report.blocks[i].type === 'list'); i += 1) recovered.push(report.blocks[i]);
  }
  const rightBlocks = [...recovered, ...before.filter((b) => !(b.type === 'heading' && /^(One Fix|Drill and reps)$/i.test(b.text)))];
  const actionLead = wrap(actionCopy[0] ?? 'One action', cur.fonts.displayBold, 18, CONTENT_W - 32);
  const actionBody = actionCopy.slice(1).flatMap((line) => wrap(line, cur.fonts.body, BODY, CONTENT_W - 32));
  const actionH = 28 + actionLead.length * 20 + actionBody.length * 13 + 12;
  const top = cur.y;
  const unlockReserve = still.type === 'empty' || report.blocks.some((b) => b.type === 'empty') ? 56 : 0;
  const frameH = Math.max(unlockReserve ? 120 : 200, top - FOOTER - actionH - 44 - unlockReserve);
  if (still.type === 'stills' && still.items.some((s) => s.jpeg)) {
    const item = still.items.find((s) => s.jpeg)!;
    await drawStill(cur, item, MARGIN, top, leftW, frameH);
    cur.page.drawText(plainReportText(item.label), { x: MARGIN, y: top - frameH - 14, size: 10, font: cur.fonts.bodyBold, color: colour(CARBON) });
    const cap = [item.time, item.caption].filter(Boolean).join('  ');
    wrap(cap, cur.fonts.body, 8, leftW).slice(0, 2).forEach((line, li) => {
      cur.page.drawText(line, { x: MARGIN, y: top - frameH - 26 - li * 10, size: 8, font: cur.fonts.body, color: colour(MUTED) });
    });
  } else if (still.type === 'empty') {
    drawEmptyCard(cur, still.text);
  }
  let y = top;
  const rightX = MARGIN + leftW + gap;
  for (let i = 0; i < rightBlocks.length; i += 1) {
    const block = rightBlocks[i];
    if (block.type === 'heading' && isCallout(block.text)) {
      const lines: string[] = [];
      while (rightBlocks[i + 1] && (rightBlocks[i + 1].type === 'para' || rightBlocks[i + 1].type === 'list')) {
        const next = rightBlocks[i + 1];
        if (next.type === 'para' && !/Some measures were not counted/.test(next.text)) lines.push(next.text);
        if (next.type === 'list') lines.push(...next.items);
        i += 1;
      }
      const copy = withHowKnown(block.text, lines.length ? lines : [block.text], report.kind);
      const lead = wrap(copy[0] ?? block.text, cur.fonts.displayBold, 18, rightW - 24);
      const body = copy.slice(1).flatMap((line) => wrap(line, cur.fonts.body, 10.5, rightW - 24));
      const h = 28 + lead.length * 20 + body.length * 14 + 12;
      cur.page.drawRectangle({ x: rightX, y: y - h, width: rightW, height: h, color: colour(FOREST) });
      cur.page.drawRectangle({ x: rightX, y: y - h, width: 4, height: h, color: colour(LIME) });
      drawTracked(cur.page, block.text, rightX + 14, y - 16, cur.fonts.bodyBold, 8, colour(IVORY), 0.7);
      lead.forEach((line, li) => {
        cur.page.drawText(line, { x: rightX + 14, y: y - 34 - li * 20, size: 18, font: cur.fonts.displayBold, color: colour(IVORY) });
      });
      body.forEach((line, li) => {
        cur.page.drawText(line, { x: rightX + 14, y: y - 34 - lead.length * 20 - li * 14, size: 10.5, font: cur.fonts.body, color: colour(IVORY) });
      });
      y -= h + 8;
      continue;
    }
    if (block.type === 'heading') {
      drawTracked(cur.page, block.text, rightX, y - 12, cur.fonts.bodyBold, 8, colour(FOREST), 0.8);
      y -= 22;
      continue;
    }
    if (block.type === 'para' || block.type === 'list') {
      const texts = block.type === 'para' ? [block.text] : block.items;
      for (const text of texts) {
        wrap(text, cur.fonts.body, BODY, rightW).forEach((line) => {
          cur.page.drawText(line, { x: rightX, y: y - BODY, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
          y -= LEAD;
        });
        y -= 4;
      }
    }
  }
  const actionTop = Math.min(y, top - frameH - 36);
  cur.page.drawRectangle({ x: MARGIN, y: actionTop - actionH, width: CONTENT_W, height: actionH, color: colour(FOREST) });
  cur.page.drawRectangle({ x: MARGIN, y: actionTop - actionH, width: 4, height: actionH, color: colour(LIME) });
  drawTracked(cur.page, 'One action', MARGIN + 16, actionTop - 16, cur.fonts.bodyBold, 8, colour(IVORY), 0.7);
  actionLead.forEach((line, i) => {
    cur.page.drawText(line, { x: MARGIN + 16, y: actionTop - 34 - i * 20, size: 18, font: cur.fonts.displayBold, color: colour(IVORY) });
  });
  actionBody.forEach((line, i) => {
    cur.page.drawText(line, { x: MARGIN + 16, y: actionTop - 34 - actionLead.length * 20 - i * 14, size: BODY, font: cur.fonts.body, color: colour(IVORY) });
  });
  cur.y = actionTop - actionH - 8;
}

function stampFooters(doc: PDFDocument, fonts: Fonts, report: ReportDoc) {
  const pages = doc.getPages();
  const junior = !!report.confidential || report.kind === 'parent' || report.kind === 'squad' || /U18/.test(reportPlain(report));
  pages.forEach((page, i) => {
    page.drawLine({ start: { x: MARGIN, y: 40 }, end: { x: PAGE.w - MARGIN, y: 40 }, thickness: 0.5, color: colour(RULE) });
    page.drawText('SHIFTUP', { x: MARGIN, y: 26, size: 8, font: fonts.bodyBold, color: colour(NAVY) });
    page.drawText(plainReportText(report.title), { x: MARGIN + 58, y: 26, size: 8, font: fonts.body, color: colour(MUTED) });
    const label = `Page ${i + 1} of ${pages.length}`;
    const w = fonts.body.widthOfTextAtSize(label, 8);
    page.drawText(label, { x: PAGE.w - MARGIN - w, y: 26, size: 8, font: fonts.body, color: colour(MUTED) });
    const source = report.kind === 'net-lab'
      ? 'Source: ball tracking and saved line and length. Release speed is an estimate at release, not radar-validated.'
      : report.kind === 'wellness'
        ? (junior ? 'Source: this junior\'s check-ins, recovery days and routine ticks. Compared only with earlier weeks. Notes are never printed.' : 'Source: your own check-ins, recovery days and routine ticks. Compared only with earlier weeks. Notes are never printed.')
        : 'Source: analysed clips. Confidence: counted readings only. Not counted readings stay blank.';
    const note = junior ? `Private and confidential. ${source}` : source;
    page.drawText(note, { x: MARGIN, y: 14, size: 8, font: fonts.body, color: colour(MUTED) });
  });
}

function reportPlain(report: ReportDoc): string {
  return report.blocks.map((b) => (b.type === 'table' ? b.rows.flat().join(' ') : '')).join(' ');
}

export async function renderReportPdf(report: ReportDoc): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(plainReportText(report.title));
  doc.setAuthor('SHIFTUP');
  const fonts = await loadFonts(doc);
  let logo: Cursor['logo'] = null;
  try { logo = await doc.embedPng(readFileSync(logoPath())); } catch { logo = null; }
  const cur = new Cursor(doc, fonts, logo, { title: report.title, name: report.name, date: report.date, kind: report.kind });
  const skip = drawHero(cur, report);
  const blocks = report.blocks.filter((b) => !skip.has(b));
  const shortEmpty = blocks.length <= 4 && blocks.some((b) => b.type === 'empty') && blocks.some((b) => b.type === 'heading' && isCallout(b.text));
  if (shortEmpty) {
    const needed = blocks.find((b) => b.type === 'empty');
    const actionAt = blocks.findIndex((b) => b.type === 'heading' && isCallout(b.text));
    const action = blocks.slice(actionAt + 1).filter((b) => b.type === 'para').map((b) => b.type === 'para' ? b.text : '').join(' ');
    for (const block of blocks.slice(0, actionAt)) {
      if (block.type === 'empty' || (block.type === 'heading' && isCallout(block.text))) continue;
      if (block.type === 'para') cur.para(block.text);
    }
    if (needed && needed.type === 'empty') drawShortEmpty(cur, needed.text, blocks[actionAt].type === 'heading' ? blocks[actionAt].text : 'One action', action, report.kind);
    stampFooters(doc, fonts, report);
    return doc.save();
  }
  const analysisEmpty = report.kind === 'analysis'
    && blocks.some((b) => b.type === 'empty')
    && !blocks.some((b) => (b.type === 'stills' || b.type === 'strip' || b.type === 'pair') && (b.type === 'pair' ? b.left.jpeg || b.right.jpeg : b.items.some((s) => s.jpeg)))
    && !blocks.some((b) => b.type === 'table');
  if (analysisEmpty) {
    const scale = blocks.find((b) => b.type === 'scale');
    if (scale && scale.type === 'scale') drawBullet(cur, scale.mark, scale.average, scale.note, scale.averageLabel ?? 'Own average');
    const stillsAt = blocks.findIndex((b) => b.type === 'heading' && /^Phase stills$/i.test(b.text));
    const stillsEmpty = stillsAt >= 0 && blocks[stillsAt + 1]?.type === 'empty' ? blocks[stillsAt + 1] : null;
    cur.heading('Phase stills');
    drawEmptyCard(cur, stillsEmpty && stillsEmpty.type === 'empty' ? stillsEmpty.text : 'Stills not available for this older clip.', true);
    const collect = (title: string) => {
      const at = blocks.findIndex((b) => b.type === 'heading' && b.text.toLowerCase() === title.toLowerCase());
      const lines: string[] = [];
      if (at < 0) return lines;
      for (let i = at + 1; i < blocks.length && (blocks[i].type === 'para' || blocks[i].type === 'list'); i += 1) {
        const next = blocks[i];
        if (next.type === 'para' && !/Some measures were not counted/.test(next.text)) lines.push(next.text);
        if (next.type === 'list') lines.push(...next.items);
      }
      return lines;
    };
    const oneFix = withHowKnown('One Fix', [...collect('One Fix'), ...collect('Drill and reps')], report.kind);
    const oneAction = withHowKnown('One action', collect('One action'), report.kind);
    drawCalloutPair(cur, 'One Fix', oneFix.length ? oneFix : ['No fix was saved for this clip.'], 'One action', oneAction.length ? oneAction : ['Next session: film three balls of the same kind and check the one focus.'], false, 14, 11);
    const measuresAt = blocks.findIndex((b) => b.type === 'heading' && /^Measures$/i.test(b.text));
    const lookAt = blocks.findIndex((b) => b.type === 'heading' && /^What good looks like$/i.test(b.text));
    const measuresEmpty = measuresAt >= 0 ? blocks[measuresAt + 1] : null;
    const lookEmpty = lookAt >= 0 ? blocks[lookAt + 1] : null;
    drawEmptyPair(
      cur,
      'Measures',
      measuresEmpty && measuresEmpty.type === 'empty' ? measuresEmpty.text : 'No measures were saved for this ball.',
      'What good looks like',
      lookEmpty && lookEmpty.type === 'empty' ? lookEmpty.text : 'Stills not available for this older clip.',
    );
    if (cur.y - FOOTER > 56) {
      drawUnlockRow(cur, report.kind, false, 88);
      if (cur.y - FOOTER > 52) drawShowRow(cur, report.kind, false);
      else drawCompactShow(cur, report.kind);
    }
    stampFooters(doc, fonts, report);
    return doc.save();
  }
  const consumed = new Set<number>();
  for (let i = 0; i < blocks.length; i += 1) {
    if (consumed.has(i)) continue;
    const block = blocks[i];
    if (block.type === 'heading' && isCallout(block.text)) {
      const lines: string[] = [];
      while (blocks[i + 1] && (blocks[i + 1].type === 'para' || blocks[i + 1].type === 'list')) {
        const next = blocks[i + 1];
        if (next.type === 'para' && !/Some measures were not counted/.test(next.text)) lines.push(next.text);
        if (next.type === 'list') lines.push(...next.items);
        i += 1;
      }
      if (/^One Fix$/i.test(block.text)) {
        const drillAt = blocks.findIndex((b, bi) => bi > i && b.type === 'heading' && /^Drill and reps$/i.test(b.text));
        if (drillAt >= 0) {
          let j = drillAt + 1;
          while (blocks[j] && (blocks[j].type === 'para' || blocks[j].type === 'list')) {
            const next = blocks[j];
            if (next.type === 'para' && !/Some measures were not counted/.test(next.text)) lines.push(next.text);
            if (next.type === 'list') lines.push(...next.items);
            consumed.add(j);
            j += 1;
          }
          consumed.add(drillAt);
        }
      }
      const copy = withHowKnown(block.text, lines.length ? lines : [block.text], report.kind);
      if (report.kind === 'progress' && /^Next 4-week block$/i.test(block.text)) {
        const actionAt = blocks.findIndex((b, bi) => bi > i && b.type === 'heading' && /^One action$/i.test(b.text));
        if (actionAt >= 0) {
          const actionLines: string[] = [];
          let j = actionAt + 1;
          while (blocks[j] && (blocks[j].type === 'para' || blocks[j].type === 'list')) {
            const next = blocks[j];
            if (next.type === 'para' && !/Some measures were not counted/.test(next.text)) actionLines.push(next.text);
            if (next.type === 'list') actionLines.push(...next.items);
            consumed.add(j);
            j += 1;
          }
          consumed.add(actionAt);
          drawCalloutPair(cur, block.text, copy, 'One action', withHowKnown('One action', actionLines.length ? actionLines : ['One action'], report.kind), true);
          continue;
        }
      }
      if (report.kind === 'progress') cur.ensure(96);
      drawCallout(cur, block.text, copy);
      continue;
    }
    if (block.type === 'para' && /Filmed |overs\.|Right-hand|Left-hand/.test(block.text) && skip.size) continue;
    if (block.type === 'heading' && blocks[i + 1]?.type === 'empty' && blocks[i + 2]?.type === 'heading' && blocks[i + 3]?.type === 'empty') {
      drawEmptyPair(cur, block.text, (blocks[i + 1] as Extract<ReportBlock, { type: 'empty' }>).text, (blocks[i + 2] as Extract<ReportBlock, { type: 'heading' }>).text, (blocks[i + 3] as Extract<ReportBlock, { type: 'empty' }>).text);
      i += 3;
      continue;
    }
    if (report.kind === 'parent' && block.type === 'heading' && /^Effort and attendance$/i.test(block.text)) {
      const effortBlock = blocks[i + 1];
      const effort = effortBlock?.type === 'para' ? effortBlock.text : '';
      const focusAt = blocks.findIndex((b, bi) => bi > i && b.type === 'heading' && /^The one thing being worked on$/i.test(b.text));
      const winsAt = blocks.findIndex((b, bi) => bi > i && b.type === 'heading' && /^Wins$/i.test(b.text));
      if (focusAt > i && winsAt > focusAt) {
        const focusLines = blocks.slice(focusAt + 1, winsAt).flatMap((b) => (b.type === 'para' ? [b.text] : []));
        drawParentIntro(cur, effort, focusLines);
        i = winsAt - 1;
        continue;
      }
    }
    if (report.kind === 'analysis' && block.type === 'heading' && /^What good looks like$/i.test(block.text)) {
      cur.heading(block.text);
      const still = blocks[i + 1];
      if (still && (still.type === 'stills' || still.type === 'empty')) {
        await drawAnalysisClose(cur, still, blocks.slice(i + 2).filter((_, idx) => !consumed.has(i + 2 + idx)), report);
        break;
      }
    }
    if (report.kind === 'progress' && block.type === 'heading' && /^Milestones$/i.test(block.text)) {
      const cards = blocks.slice(i + 1, i + 4).filter((b) => b.type === 'para').map((b) => b.type === 'para' ? b.text : '');
      if (cards.length === 3) {
        if (cur.y - FOOTER < 176) cur.ensure(176);
        cur.heading(block.text);
        const gap = 8;
        const colW = (CONTENT_W - gap * 2) / 3;
        const parts = cards.map(milestoneParts);
        const leftover = cur.y - FOOTER;
        const countRoom = leftover > 248 ? 108 : leftover > 220 ? 96 : 0;
        const h = Math.max(132, Math.min(countRoom ? 168 : 176, leftover - 12 - countRoom));
        const top = cur.y;
        parts.forEach((part, ci) => {
          const x = MARGIN + ci * (colW + gap);
          cur.page.drawRectangle({ x, y: top - h, width: colW, height: h, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
          cur.page.drawRectangle({ x, y: top - h, width: 4, height: h, color: colour(FOREST) });
          drawTracked(cur.page, part.label, x + 14, top - 22, cur.fonts.bodyBold, 8, colour(FOREST), 0.7);
          const numeric = /^\d+(?:\.\d+)?$/.test(part.value);
          const note = /personal best/i.test(part.label) ? 'From counted Marks only.'
            : /consistent/i.test(part.label) ? 'Smallest spread across counted readings.'
            : /mastered/i.test(part.label) ? 'Last three counted readings at 85 or above.'
            : '';
          if (numeric) {
            const compact = h < 168;
            const valueY = top - (compact ? 50 : 64);
            cur.page.drawText(part.value, { x: x + 14, y: valueY, size: compact ? 28 : 36, font: cur.fonts.displayBold, color: colour(NAVY) });
            const mark = Number(part.value);
            const gapToTarget = Number.isFinite(mark) ? Math.max(0, 85 - mark) : 0;
            const gapLine = gapToTarget === 0 ? 'On the 85 target.' : `${gapToTarget} points from the 85 target.`;
            const noteLines = wrap(note, cur.fonts.body, BODY, colW - 28);
            noteLines.forEach((line, li) => {
              cur.page.drawText(line, { x: x + 14, y: valueY - (compact ? 16 : 22) - li * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
            });
            if (Number.isFinite(mark)) {
              const barW = colW - 28;
              const barH = compact ? 8 : 12;
              const showScale = h >= 128;
              const footerNote = h >= 156;
              const barY = top - h + (footerNote ? 42 : showScale ? 30 : 20);
              const noteBottom = valueY - (compact ? 16 : 22) - Math.max(0, noteLines.length - 1) * LEAD - 12;
              const gapY = barY + barH + 12;
              if (gapY + 10 < noteBottom) {
                cur.page.drawText(gapLine, { x: x + 14, y: gapY, size: compact ? 8 : BODY, font: cur.fonts.body, color: colour(CARBON) });
              }
              cur.page.drawRectangle({ x: x + 14, y: barY, width: barW, height: barH, color: colour(RULE) });
              cur.page.drawRectangle({ x: x + 14, y: barY, width: Math.max(2, (Math.min(100, mark) / 100) * barW), height: barH, color: colour(FOREST) });
              cur.page.drawRectangle({ x: x + 14 + barW * 0.85, y: barY - 3, width: 1, height: compact ? 14 : 18, color: colour(NAVY) });
              if (showScale) {
                cur.page.drawText('0', { x: x + 14, y: barY - 12, size: 8, font: cur.fonts.body, color: colour(MUTED) });
                cur.page.drawText('85', { x: x + 14 + barW * 0.85 - 6, y: barY - 12, size: 8, font: cur.fonts.body, color: colour(MUTED) });
                cur.page.drawText('100', { x: x + 14 + barW - 16, y: barY - 12, size: 8, font: cur.fonts.body, color: colour(MUTED) });
              }
              if (footerNote) {
                cur.page.drawText(gapY + 10 < noteBottom ? 'The notch is the 85 target.' : gapLine, { x: x + 14, y: top - h + 12, size: 8, font: cur.fonts.body, color: colour(MUTED) });
              } else if (gapY + 10 >= noteBottom) {
                cur.page.drawText(gapLine, { x: x + 14, y: top - h + 12, size: 8, font: cur.fonts.body, color: colour(MUTED) });
              }
              if (!countRoom) {
                const countLine = 'Highest counted Mark in this report.';
                const bandTop = noteBottom - 2;
                const bandBottom = barY + barH + 6;
                if (bandTop - 10 > bandBottom) {
                  cur.page.drawText(countLine, { x: x + 14, y: bandTop - 10, size: 8, font: cur.fonts.body, color: colour(MUTED) });
                }
              }
            }
          } else {
            const compact = h < 168;
            const valueLines = wrap(part.value, cur.fonts.displayBold, compact ? 16 : 20, colW - 28).slice(0, 3);
            const valueTop = top - (compact ? 42 : 52);
            valueLines.forEach((line, li) => {
              cur.page.drawText(line, { x: x + 14, y: valueTop - li * (compact ? 18 : 22), size: compact ? 16 : 20, font: cur.fonts.displayBold, color: colour(NAVY) });
            });
            const tag = /none yet/i.test(part.value) ? 'Not yet' : 'Counted';
            const tagW = cur.fonts.bodyBold.widthOfTextAtSize(tag, 8) + 12;
            const tagY = valueTop - valueLines.length * (compact ? 18 : 22) - 6;
            cur.page.drawRectangle({ x: x + 14, y: tagY, width: tagW, height: 14, color: colour(tag === 'Counted' ? FOREST : '#F0E2BE') });
            cur.page.drawText(tag, { x: x + 20, y: tagY + 4, size: 8, font: cur.fonts.bodyBold, color: colour(tag === 'Counted' ? IVORY : CARBON) });
            const noteLines = note ? wrap(note, cur.fonts.body, BODY, colW - 28) : [];
            noteLines.forEach((line, li) => {
              cur.page.drawText(line, { x: x + 14, y: tagY - 20 - li * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
            });
            const countNote = /consistent/i.test(part.label)
              ? 'Most consistent skill has the smallest spread across counted readings.'
              : /mastered/i.test(part.label)
                ? 'A fix is mastered after the last three counted readings sit at 85 or above.'
                : tag === 'Counted' ? 'From counted readings only.' : 'Not counted as mastered yet.';
            const fullCount = wrap(countNote, cur.fonts.body, 8, colW - 28);
            const shortCount = /consistent/i.test(part.label)
              ? 'Smallest spread of counted readings.'
              : /mastered/i.test(part.label)
                ? 'Mastered after three readings at 85+.'
                : tag === 'Counted' ? 'From counted readings only.' : 'Not counted as mastered yet.';
            const noteBottom = tagY - 20 - Math.max(0, noteLines.length - 1) * LEAD - 12;
            const fullNeed = 16 + fullCount.length * 10;
            const countLines = top - h + fullNeed < noteBottom - 4 ? fullCount : wrap(shortCount, cur.fonts.body, 8, colW - 28);
            if (top - h + 10 + countLines.length * 10 < noteBottom - 2) {
              cur.page.drawLine({ start: { x: x + 14, y: top - h + 8 + countLines.length * 10 }, end: { x: x + colW - 14, y: top - h + 8 + countLines.length * 10 }, thickness: 0.4, color: colour(RULE) });
              countLines.forEach((line, li) => {
                cur.page.drawText(line, { x: x + 14, y: top - h + 8 + (countLines.length - 1 - li) * 10, size: 8, font: cur.fonts.body, color: colour(MUTED) });
              });
            }
          }
        });
        cur.y = top - h - 10;
        if (countRoom && cur.y - FOOTER > 72) {
          cur.heading('How these are counted');
          const countTop = cur.y;
          const countH = Math.max(64, Math.min(80, cur.y - FOOTER - 8));
          const notes = [
            'Personal best is the highest counted Mark in this report.',
            'Most consistent skill has the smallest spread across counted readings.',
            'A fix is mastered after the last three counted readings sit at 85 or above.',
          ];
          notes.forEach((text, ci) => {
            const x = MARGIN + ci * (colW + gap);
            cur.page.drawRectangle({ x, y: countTop - countH, width: colW, height: countH, color: colour(WHITE), borderColor: colour(RULE), borderWidth: 0.8 });
            cur.page.drawRectangle({ x, y: countTop - countH, width: 4, height: countH, color: colour(FOREST) });
            wrap(text, cur.fonts.body, BODY, colW - 24).forEach((line, li) => {
              cur.page.drawText(line, { x: x + 14, y: countTop - 22 - li * LEAD, size: BODY, font: cur.fonts.body, color: colour(CARBON) });
            });
          });
          cur.y = countTop - countH - 8;
        }
        i += 3;
        continue;
      }
    }
    if (report.kind === 'progress' && block.type === 'heading' && /^Best and latest/i.test(block.text) && cur.y - FOOTER < 248) {
      cur.ensure(248);
    }
    if (block.type === 'heading' && !isCallout(block.text)) {
      const next = blocks[i + 1];
      const keep = next?.type === 'stills' || next?.type === 'strip'
        ? 28 + (next.items.filter((s) => s.jpeg).length <= 1 ? 200 : 140)
        : next?.type === 'pair' ? 188
        : next?.type === 'table' ? 28 + 22 + next.rows.length * 24 + 16
        : next?.type === 'empty' ? 92
        : next?.type === 'worm' || next?.type === 'skills' || next?.type === 'pitch' ? 88
        : next?.type === 'bars' ? (report.kind === 'session-progress' ? 28 + Math.ceil(next.items.length / 2) * 20 : 36 + Math.ceil(next.items.length / 2) * 24)
        : 36;
      cur.ensure(keep);
    }
    if (block.type === 'empty') {
      drawEmptyCard(cur, block.text);
      continue;
    }
    const following = blocks.slice(i + 1);
    const calloutsFollow = following.some((b) => b.type === 'heading' && isCallout(b.text));
    const scorecardFollows = following.some((b) => b.type === 'table' && b.headers[0] === 'Measure');
    const stripFollows = following.find((b) => b.type === 'strip');
    const stripCount = stripFollows && stripFollows.type === 'strip' ? stripFollows.items.filter((s) => s.jpeg).length : 0;
    const fill = block.type === 'pair' || (block.type === 'stills' && block.items.filter((s) => s.jpeg).length > 1);
    const calloutReserve = report.kind === 'progress' ? 196 : 176;
    const stripNeed = stripCount ? 28 + Math.ceil(stripCount / 3) * (stripCount > 6 ? 80 : 88) + (calloutsFollow ? calloutReserve : 0) : 0;
    const reserve = report.kind === 'analysis' && block.type === 'stills' && calloutsFollow && !scorecardFollows ? 148
      : report.kind === 'analysis' && scorecardFollows ? 140
      : scorecardFollows ? 300
      : report.kind === 'progress' && block.type === 'pair' ? Math.max(36, stripNeed)
      : report.kind === 'progress' && block.type === 'strip' ? (calloutsFollow ? 196 : 24)
      : report.kind === 'session-progress' && block.type === 'pair' ? 176
      : stripNeed && cur.y - FOOTER > stripNeed + 80 ? Math.min(stripNeed, 240)
      : stripCount ? 0
      : calloutsFollow ? (report.kind === 'session-progress' ? 96 : 148)
      : 0;
    await drawBlock(cur, block, report, { fill, reserve });
  }
  const hasPitch = blocks.some((b) => b.type === 'pitch');
  if (!hasPitch && blocks.some((b) => b.type === 'empty') && cur.y - FOOTER > 28) {
    const before = cur.y;
    if (cur.y - FOOTER > 72) drawUnlockRow(cur, report.kind, cur.y - FOOTER > 160, cur.y - FOOTER > 220 ? 112 : 0);
    if (cur.y === before) drawCompactUnlock(cur, report.kind);
    if (cur.y - FOOTER > 72) drawShowRow(cur, report.kind, true);
  }
  stampFooters(doc, fonts, report);
  return doc.save();
}

export function pdfResponse(bytes: Uint8Array, filename: string): Response {
  return new Response(Buffer.from(bytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
