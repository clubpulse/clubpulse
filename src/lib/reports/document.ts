// Draws a V8 PDF: navy header, official logo, ivory page, Barlow Condensed numbers, Inter body.

import { readFileSync } from 'fs';
import { join } from 'path';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { ReportBlock, ReportDoc } from './model';
import { CARBON, FOREST, IVORY, LIME, MUTED, NAVY, RULE, hexRgb } from './theme';
import { plainReportText } from './text';

const PAGE = { w: 595.28, h: 841.89 };
const MARGIN = 40;
const CONTENT_W = PAGE.w - MARGIN * 2;
const FOOTER = 36;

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

class Cursor {
  doc: PDFDocument;
  fonts: Fonts;
  page: PDFPage;
  y: number;
  logo: Awaited<ReturnType<PDFDocument['embedPng']>> | null;
  meta: { title: string; name: string; date: string };

  constructor(doc: PDFDocument, fonts: Fonts, logo: Cursor['logo'], meta: Cursor['meta']) {
    this.doc = doc;
    this.fonts = fonts;
    this.logo = logo;
    this.meta = meta;
    this.page = doc.addPage([PAGE.w, PAGE.h]);
    this.y = PAGE.h;
    this.header();
  }

  header() {
    this.page.drawRectangle({ x: 0, y: 0, width: PAGE.w, height: PAGE.h, color: colour(IVORY) });
    this.page.drawRectangle({ x: 0, y: PAGE.h - 72, width: PAGE.w, height: 72, color: colour(NAVY) });
    this.page.drawRectangle({ x: 0, y: PAGE.h - 76, width: PAGE.w, height: 4, color: colour(LIME) });
    if (this.logo) {
      const h = 26;
      const w = (this.logo.width / this.logo.height) * h;
      this.page.drawImage(this.logo, { x: MARGIN, y: PAGE.h - 40, width: w, height: h });
    }
    this.page.drawText(plainReportText(this.meta.title), { x: MARGIN, y: PAGE.h - 62, size: 10, font: this.fonts.body, color: colour(IVORY) });
    const right = `${plainReportText(this.meta.name)}   ${plainReportText(this.meta.date)}`;
    const rw = this.fonts.body.widthOfTextAtSize(right, 10);
    this.page.drawText(right, { x: PAGE.w - MARGIN - rw, y: PAGE.h - 42, size: 10, font: this.fonts.body, color: colour(IVORY) });
    this.y = PAGE.h - 96;
  }

  ensure(need: number) {
    if (this.y - need > FOOTER + 8) return;
    this.page = this.doc.addPage([PAGE.w, PAGE.h]);
    this.y = PAGE.h;
    this.header();
  }

  heading(text: string) {
    this.ensure(26);
    this.y -= 6;
    this.page.drawText(plainReportText(text), { x: MARGIN, y: this.y - 14, size: 15, font: this.fonts.displayBold, color: colour(CARBON) });
    this.y -= 24;
  }

  para(text: string, size = 11) {
    const lines = wrap(text, this.fonts.body, size, CONTENT_W);
    for (const line of lines) {
      this.ensure(15);
      this.page.drawText(line, { x: MARGIN, y: this.y - 11, size, font: this.fonts.body, color: colour(CARBON) });
      this.y -= 15;
    }
    this.y -= 3;
  }

  muted(text: string) {
    const lines = wrap(text, this.fonts.body, 9, CONTENT_W);
    for (const line of lines) {
      this.ensure(13);
      this.page.drawText(line, { x: MARGIN, y: this.y - 10, size: 9, font: this.fonts.body, color: colour(MUTED) });
      this.y -= 13;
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

function drawScale(cur: Cursor, mark: number | null, average: number | null, last: number | null | undefined, averageLabel = 'Own avg') {
  cur.ensure(58);
  const x = MARGIN;
  const y = cur.y - 22;
  const w = CONTENT_W;
  cur.page.drawRectangle({ x, y, width: w, height: 14, color: colour(RULE) });
  cur.page.drawRectangle({ x: x + w * 0.85, y, width: w * 0.15, height: 14, color: colour('#dfe8c8') });
  const markAt = (v: number) => x + Math.max(0, Math.min(100, v)) / 100 * w;
  if (average != null) {
    cur.page.drawRectangle({ x: markAt(average) - 1, y: y - 5, width: 2, height: 24, color: colour(FOREST) });
    const label = `${averageLabel} ${Math.round(average)}`;
    const lw = cur.fonts.body.widthOfTextAtSize(label, 8);
    cur.page.drawText(label, { x: Math.max(x, Math.min(markAt(average) - lw / 2, PAGE.w - MARGIN - lw)), y: y + 20, size: 8, font: cur.fonts.body, color: colour(FOREST) });
  }
  if (last != null && last !== average) cur.page.drawRectangle({ x: markAt(last) - 1, y: y - 5, width: 2, height: 24, color: colour(MUTED) });
  if (mark != null) cur.page.drawCircle({ x: markAt(mark), y: y + 7, size: 6, color: colour(NAVY) });
  cur.page.drawText('0', { x, y: y - 16, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.page.drawText('85 on target', { x: x + w * 0.85 - 18, y: y - 16, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.page.drawText('100', { x: x + w - 16, y: y - 16, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  cur.y -= 52;
}

function drawWorm(cur: Cursor, marks: Array<number | null>, rolling: Array<number | null>, bestIndex: number, latestIndex: number, h = 168) {
  const axis = 28;
  cur.ensure(h + 28);
  const x = MARGIN + axis;
  const y = cur.y - h;
  const w = CONTENT_W - axis;
  cur.page.drawRectangle({ x, y, width: w, height: h, color: colour('#ffffff'), borderColor: colour(RULE), borderWidth: 1 });
  cur.page.drawRectangle({ x, y: y + h * 0.85, width: w, height: h * 0.15, color: colour('#eef3dc') });
  for (const tick of [0, 50, 85, 100]) {
    const ty = y + (tick / 100) * h;
    cur.page.drawLine({ start: { x, y: ty }, end: { x: x + w, y: ty }, thickness: 0.4, color: colour(RULE) });
    cur.page.drawText(String(tick), { x: MARGIN, y: ty - 3, size: 8, font: cur.fonts.body, color: colour(MUTED) });
  }
  const n = Math.max(1, marks.length - 1);
  const pt = (i: number, v: number) => ({ x: x + 10 + (i / n) * (w - 20), y: y + 8 + (Math.max(0, Math.min(100, v)) / 100) * (h - 16) });
  let prev: { x: number; y: number } | null = null;
  marks.forEach((m, i) => {
    if (m == null) { prev = null; return; }
    const p = pt(i, m);
    if (prev) cur.page.drawLine({ start: prev, end: p, thickness: 1.6, color: colour(NAVY) });
    const best = i === bestIndex;
    const latest = i === latestIndex;
    cur.page.drawCircle({ x: p.x, y: p.y, size: best || latest ? 4.2 : 2.6, color: colour(best ? FOREST : NAVY) });
    prev = p;
  });
  let prevR: { x: number; y: number } | null = null;
  rolling.forEach((m, i) => {
    if (m == null) { prevR = null; return; }
    const p = pt(i, m);
    if (prevR) cur.page.drawLine({ start: prevR, end: p, thickness: 1, color: colour(MUTED), dashArray: [3, 2] });
    prevR = p;
  });
  cur.page.drawText('Solid line: Mark. Dashed line: rolling average. Shaded band: on target, 85 and above.', {
    x: MARGIN, y: y - 14, size: 8, font: cur.fonts.body, color: colour(MUTED),
  });
  cur.y -= h + 26;
}

function drawPitch(cur: Cursor, balls: Extract<ReportBlock, { type: 'pitch' }>['balls'], outcomes?: Extract<ReportBlock, { type: 'pitch' }>['outcomes']) {
  const h = 248;
  const w = 196;
  const axis = 46;
  cur.ensure(h + 42);
  const x = MARGIN + axis;
  const y = cur.y - h;
  cur.page.drawRectangle({ x, y, width: w, height: h, color: colour('#e7efe4'), borderColor: colour(FOREST), borderWidth: 1 });
  const lengths = ['short', 'good', 'full', 'yorker'];
  const lines = ['wide_off', 'off', 'middle', 'leg', 'down_leg'];
  lengths.forEach((length, i) => {
    const bandY = y + (i * h) / 4;
    cur.page.drawLine({ start: { x, y: bandY }, end: { x: x + w, y: bandY }, thickness: 0.5, color: colour(RULE) });
    const label = length === 'yorker' ? 'Yorker' : length[0].toUpperCase() + length.slice(1);
    const lw = cur.fonts.body.widthOfTextAtSize(label, 8);
    cur.page.drawText(label, {
      x: x - 8 - lw, y: bandY + h / 8 - 3, size: 8, font: cur.fonts.body, color: colour(MUTED),
    });
  });
  ['Wd off', 'Off', 'Mid', 'Leg', 'Dn leg'].forEach((label, i) => {
    const tw = cur.fonts.body.widthOfTextAtSize(label, 7);
    cur.page.drawText(label, { x: x + ((i + 0.5) * w) / 5 - tw / 2, y: y - 12, size: 7, font: cur.fonts.body, color: colour(MUTED) });
  });
  lines.forEach((_, i) => {
    const lx = x + ((i + 0.5) * w) / 5;
    cur.page.drawLine({ start: { x: lx, y }, end: { x: lx, y: y + h }, thickness: 0.3, color: colour('#c5d4c0') });
  });
  const plotted = balls.filter((b) => b.line || b.length || b.pitch);
  for (const ball of plotted) {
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
    cur.page.drawCircle({ x: px, y: py, size: 4, color: colour(ball.wicket ? '#D0112B' : NAVY) });
  }
  const anyPitch = balls.some((b) => b.pitch);
  cur.page.drawText(anyPitch ? 'Bounce points from ball tracking.' : 'Marks sit in the recorded line and length zone. Bounce coordinates were not saved.', {
    x: MARGIN, y: y - 26, size: 8, font: cur.fonts.body, color: colour(MUTED),
  });
  if (outcomes?.length) {
    const tx = x + w + 16;
    const tw = PAGE.w - MARGIN - tx;
    const cols = [tw * 0.34, tw * 0.22, tw * 0.22, tw * 0.22];
    const headers = ['Length', 'Balls', 'Runs', 'Wickets'];
    let ty = cur.y;
    cur.page.drawRectangle({ x: tx, y: ty - 18, width: tw, height: 18, color: colour(NAVY) });
    let hx = tx;
    headers.forEach((label, i) => {
      cur.page.drawText(label, { x: hx + 4, y: ty - 13, size: 8, font: cur.fonts.bodyBold, color: colour(IVORY) });
      hx += cols[i];
    });
    ty -= 18;
    outcomes.forEach((row, ri) => {
      if (ri % 2 === 0) cur.page.drawRectangle({ x: tx, y: ty - 18, width: tw, height: 18, color: colour('#ffffff') });
      const cells = [row.length, row.balls, row.runs, row.wickets];
      let cx = tx;
      cells.forEach((cell, i) => {
        cur.page.drawText(plainReportText(cell), { x: cx + 4, y: ty - 13, size: 8, font: cur.fonts.body, color: colour(CARBON) });
        cx += cols[i];
      });
      ty -= 18;
    });
  }
  cur.y -= h + 40;
}

async function drawStillGrid(cur: Cursor, usable: Array<{ label: string; jpeg: Uint8Array | null; caption?: string; lookFor?: string; time?: string }>, perRow: number, maxH = 220) {
  const gap = 12;
  const slot = (CONTENT_W - gap * (perRow - 1)) / perRow;
  for (let start = 0; start < usable.length; start += perRow) {
    const row = usable.slice(start, start + perRow);
    const sizes = await Promise.all(row.map(async (still) => {
      const img = await cur.doc.embedJpg(still.jpeg as Uint8Array);
      const scale = Math.min(slot / img.width, maxH / img.height);
      return { w: img.width * scale, h: img.height * scale };
    }));
    const h = Math.max(...sizes.map((s) => s.h));
    const w = slot;
    const captions = row.map((still) => wrap([still.caption, still.lookFor].filter(Boolean).join(' '), cur.fonts.body, 8, w));
    const capLines = Math.max(1, ...captions.map((lines) => lines.length));
    const captionTop = row.some((still) => still.time) ? 42 : 30;
    cur.ensure(h + captionTop + capLines * 10);
    const top = cur.y;
    for (let i = 0; i < row.length; i += 1) {
      const x = MARGIN + i * (slot + gap) + (slot - sizes[i].w) / 2;
      await drawStill(cur, row[i], x, sizes[i].w, top, sizes[i].h);
      captions[i].forEach((line, li) => {
        cur.page.drawText(line, { x: MARGIN + i * (slot + gap), y: top - h - captionTop - li * 10, size: 8, font: cur.fonts.body, color: colour(MUTED) });
      });
    }
    cur.y -= h + captionTop + capLines * 10 + 8;
  }
}

async function drawStill(cur: Cursor, still: { label: string; jpeg: Uint8Array | null; caption?: string; lookFor?: string; time?: string }, x: number, w: number, top: number, forcedH?: number): Promise<number> {
  if (!still.jpeg) return 0;
  const img = await cur.doc.embedJpg(still.jpeg);
  const h = forcedH ?? (img.height / img.width) * w;
  cur.page.drawImage(img, { x, y: top - h, width: w, height: h });
  cur.page.drawText(plainReportText(still.label), { x, y: top - h - 14, size: 9, font: cur.fonts.bodyBold, color: colour(CARBON) });
  let used = h + 18;
  if (still.time) {
    cur.page.drawText(plainReportText(still.time), { x, y: top - h - 26, size: 8, font: cur.fonts.body, color: colour(MUTED) });
    used += 12;
  }
  return used;
}

async function drawBlock(cur: Cursor, block: ReportBlock) {
  if (block.type === 'break') {
    cur.page = cur.doc.addPage([PAGE.w, PAGE.h]);
    cur.y = PAGE.h;
    cur.header();
    return;
  }
  if (block.type === 'verdict') {
    cur.ensure(36);
    cur.para(block.text, 13);
    return;
  }
  if (block.type === 'scale') {
    drawScale(cur, block.mark, block.average, block.last, block.averageLabel);
    cur.muted(block.note);
    cur.y -= 4;
    return;
  }
  if (block.type === 'worm') {
    drawWorm(cur, block.marks, block.rolling, block.bestIndex, block.latestIndex, block.marks.length <= 4 ? 188 : 168);
    cur.muted(block.note);
    return;
  }
  if (block.type === 'pitch') {
    drawPitch(cur, block.balls, block.outcomes);
    return;
  }
  if (block.type === 'skills') {
    for (const series of block.series) {
      cur.ensure(52);
      const latest = [...series.scores].reverse().find((v) => v != null);
      cur.page.drawText(plainReportText(series.label), { x: MARGIN, y: cur.y - 10, size: 9, font: cur.fonts.body, color: colour(CARBON) });
      cur.page.drawText(latest == null ? 'n/c' : String(latest), { x: PAGE.w - MARGIN - 24, y: cur.y - 10, size: 10, font: cur.fonts.displayBold, color: colour(FOREST) });
      const w = CONTENT_W;
      const x0 = MARGIN;
      const y = cur.y - 44;
      const h = 28;
      cur.page.drawRectangle({ x: x0, y, width: w, height: h, color: colour('#ffffff'), borderColor: colour(RULE), borderWidth: 0.6 });
      cur.page.drawRectangle({ x: x0, y: y + h * 0.85, width: w, height: h * 0.15, color: colour('#eef3dc') });
      const n = Math.max(1, series.scores.length - 1);
      let prev: { x: number; y: number } | null = null;
      series.scores.forEach((s, i) => {
        if (s == null) { prev = null; return; }
        const p = { x: x0 + 4 + (i / n) * (w - 8), y: y + 2 + (Math.max(0, Math.min(100, s)) / 100) * (h - 4) };
        if (prev) cur.page.drawLine({ start: prev, end: p, thickness: 1.2, color: colour(FOREST) });
        cur.page.drawCircle({ x: p.x, y: p.y, size: 2, color: colour(NAVY) });
        prev = p;
      });
      cur.y -= 52;
    }
    return;
  }
  if (block.type === 'heading') { cur.heading(block.text); return; }
  if (block.type === 'para') { cur.para(block.text); return; }
  if (block.type === 'empty') {
    const lines = wrap(block.text, cur.fonts.body, 11, CONTENT_W - 24);
    const boxH = Math.max(40, lines.length * 15 + 18);
    cur.ensure(boxH + 8);
    cur.page.drawRectangle({ x: MARGIN, y: cur.y - boxH, width: CONTENT_W, height: boxH, color: colour('#ffffff'), borderColor: colour(RULE), borderWidth: 1 });
    lines.forEach((line, i) => {
      cur.page.drawText(line, { x: MARGIN + 12, y: cur.y - 22 - i * 15, size: 11, font: cur.fonts.body, color: colour(MUTED) });
    });
    cur.y -= boxH + 10;
    return;
  }
  if (block.type === 'stat') {
    cur.ensure(58);
    cur.muted(block.label);
    cur.page.drawText(plainReportText(block.value), { x: MARGIN, y: cur.y - 28, size: 32, font: cur.fonts.displayBold, color: colour(FOREST) });
    cur.y -= 36;
    if (block.note) cur.muted(block.note);
    cur.y -= 4;
    return;
  }
  if (block.type === 'list') {
    for (const item of block.items) cur.para(item);
    return;
  }
  if (block.type === 'bars') {
    const max = Math.max(1, ...block.items.map((i) => i.value));
    for (const item of block.items) {
      cur.ensure(22);
      cur.page.drawText(plainReportText(item.label), { x: MARGIN, y: cur.y - 12, size: 9, font: cur.fonts.body, color: colour(CARBON) });
      const barW = 280;
      const x = MARGIN + 170;
      cur.page.drawRectangle({ x, y: cur.y - 16, width: barW, height: 12, color: colour(RULE) });
      cur.page.drawRectangle({ x, y: cur.y - 16, width: Math.max(2, (item.value / Math.max(100, max)) * barW), height: 12, color: colour(FOREST) });
      if (block.average != null) {
        const ax = x + Math.max(0, Math.min(100, block.average)) / Math.max(100, max) * barW;
        cur.page.drawRectangle({ x: ax - 1.1, y: cur.y - 19, width: 2.2, height: 18, color: colour(NAVY) });
      }
      cur.page.drawText(String(item.value), { x: x + barW + 8, y: cur.y - 13, size: 11, font: cur.fonts.displayBold, color: colour(CARBON) });
      cur.y -= 26;
    }
    cur.y -= 4;
    return;
  }
  if (block.type === 'table') {
    const cols = block.headers.length || 1;
    const widths = block.headers[1] === 'Focus' ? [CONTENT_W * 0.18, CONTENT_W * 0.46, CONTENT_W * 0.22, CONTENT_W * 0.14]
      : cols === 4 && block.headers[3] === 'What this means' ? [CONTENT_W * 0.22, CONTENT_W * 0.10, CONTENT_W * 0.16, CONTENT_W * 0.52]
      : cols === 4 ? [CONTENT_W * 0.28, CONTENT_W * 0.24, CONTENT_W * 0.24, CONTENT_W * 0.24]
      : cols === 5 && block.headers[4] === 'Focus' ? [CONTENT_W * 0.22, CONTENT_W * 0.12, CONTENT_W * 0.10, CONTENT_W * 0.28, CONTENT_W * 0.28]
      : cols === 5 ? [CONTENT_W * 0.22, CONTENT_W * 0.14, CONTENT_W * 0.22, CONTENT_W * 0.14, CONTENT_W * 0.28]
      : cols > 5 ? [CONTENT_W * 0.16, ...Array.from({ length: cols - 1 }, () => (CONTENT_W * 0.84) / (cols - 1))]
      : Array.from({ length: cols }, () => CONTENT_W / cols);
    const colX = (i: number) => MARGIN + widths.slice(0, i).reduce((a, b) => a + b, 0);
    const headerLines = block.headers.map((h, i) => wrap(plainReportText(h), cur.fonts.bodyBold, 7, widths[i] - 8));
    const headerH = Math.max(18, Math.max(...headerLines.map((lines) => lines.length)) * 9 + 8);
    cur.ensure(headerH + 4);
    cur.page.drawRectangle({ x: MARGIN, y: cur.y - headerH, width: CONTENT_W, height: headerH, color: colour(NAVY) });
    headerLines.forEach((lines, i) => {
      lines.forEach((text, li) => {
        cur.page.drawText(text, { x: colX(i) + 4, y: cur.y - 12 - li * 9, size: 7, font: cur.fonts.bodyBold, color: colour(IVORY) });
      });
    });
    cur.y -= headerH;
    block.rows.forEach((row, ri) => {
      const wrapped = row.map((cell, i) => wrap(plainReportText(cell), cur.fonts.body, 8, widths[i] - 8));
      const lines = Math.max(1, ...wrapped.map((w) => w.length));
      const rowH = lines * 11 + 8;
      cur.ensure(rowH);
      if (ri % 2 === 0) cur.page.drawRectangle({ x: MARGIN, y: cur.y - rowH, width: CONTENT_W, height: rowH, color: colour('#ffffff') });
      wrapped.forEach((cellLines, i) => {
        cellLines.forEach((text, li) => {
          cur.page.drawText(text, { x: colX(i) + 4, y: cur.y - 12 - li * 11, size: 8, font: cur.fonts.body, color: colour(CARBON) });
        });
      });
      cur.page.drawLine({ start: { x: MARGIN, y: cur.y - rowH }, end: { x: MARGIN + CONTENT_W, y: cur.y - rowH }, thickness: 0.4, color: colour(RULE) });
      cur.y -= rowH;
    });
    cur.y -= 8;
    return;
  }
  if (block.type === 'stills') {
    const usable = block.items.filter((s) => s.jpeg);
    if (!usable.length) {
      await drawBlock(cur, { type: 'empty', text: block.empty });
      return;
    }
    if (block.compact && usable.length > 1) {
      await drawStillGrid(cur, usable, 3, 188);
      return;
    }
    const maxW = 200;
    const maxH = 168;
    for (const still of usable) {
      try {
        const img = await cur.doc.embedJpg(still.jpeg as Uint8Array);
        const scale = Math.min(maxW / img.width, maxH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        cur.ensure(h + 48);
        cur.page.drawImage(img, { x: MARGIN, y: cur.y - h - 4, width: w, height: h });
        const textX = MARGIN + w + 12;
        const textW = CONTENT_W - w - 12;
        cur.page.drawText(plainReportText(still.label), { x: textX, y: cur.y - 16, size: 11, font: cur.fonts.bodyBold, color: colour(CARBON) });
        let ty = cur.y - 32;
        if (still.time) {
          cur.page.drawText(plainReportText(still.time), { x: textX, y: ty, size: 8, font: cur.fonts.body, color: colour(MUTED) });
          ty -= 14;
        }
        if (still.caption) {
          for (const line of wrap(still.caption, cur.fonts.body, 9, textW)) {
            cur.page.drawText(line, { x: textX, y: ty, size: 9, font: cur.fonts.body, color: colour(CARBON) });
            ty -= 12;
          }
        }
        if (still.lookFor) {
          for (const line of wrap(still.lookFor, cur.fonts.body, 9, textW)) {
            cur.page.drawText(line, { x: textX, y: ty, size: 9, font: cur.fonts.body, color: colour(MUTED) });
            ty -= 12;
          }
        }
        cur.y -= Math.max(h, 72) + 16;
      } catch {
        cur.para(`${still.label}: still could not be drawn.`);
      }
    }
    return;
  }
  if (block.type === 'strip') {
    const usable = block.items.filter((s) => s.jpeg);
    if (!usable.length) {
      await drawBlock(cur, { type: 'empty', text: block.empty });
      return;
    }
    await drawStillGrid(cur, usable, 4, 88);
    return;
  }
  if (block.type === 'pair') {
    if (!block.left.jpeg || !block.right.jpeg) {
      await drawBlock(cur, { type: 'empty', text: block.empty });
      return;
    }
    try {
      const left = await cur.doc.embedJpg(block.left.jpeg);
      const right = await cur.doc.embedJpg(block.right.jpeg);
      const slot = (CONTENT_W - 16) / 2;
      const maxH = block.maxH ?? 168;
      const leftScale = Math.min(slot / left.width, maxH / left.height);
      const rightScale = Math.min(slot / right.width, maxH / right.height);
      const lw = left.width * leftScale;
      const lh = left.height * leftScale;
      const rw = right.width * rightScale;
      const rh = right.height * rightScale;
      const h = Math.max(lh, rh);
      const leftCap = wrap(block.left.caption ?? '', cur.fonts.body, 8, slot);
      const rightCap = wrap(block.right.caption ?? '', cur.fonts.body, 8, slot);
      const capLines = Math.max(leftCap.filter(Boolean).length, rightCap.filter(Boolean).length);
      cur.ensure(h + 36 + capLines * 10);
      cur.page.drawImage(left, { x: MARGIN + (slot - lw) / 2, y: cur.y - lh - 4, width: lw, height: lh });
      cur.page.drawImage(right, { x: MARGIN + slot + 16 + (slot - rw) / 2, y: cur.y - rh - 4, width: rw, height: rh });
      cur.page.drawText(plainReportText(block.left.label), { x: MARGIN, y: cur.y - h - 18, size: 9, font: cur.fonts.bodyBold, color: colour(CARBON) });
      cur.page.drawText(plainReportText(block.right.label), { x: MARGIN + slot + 16, y: cur.y - h - 18, size: 9, font: cur.fonts.bodyBold, color: colour(CARBON) });
      leftCap.filter(Boolean).forEach((line, li) => {
        cur.page.drawText(line, { x: MARGIN, y: cur.y - h - 32 - li * 10, size: 8, font: cur.fonts.body, color: colour(MUTED) });
      });
      rightCap.filter(Boolean).forEach((line, li) => {
        cur.page.drawText(line, { x: MARGIN + slot + 16, y: cur.y - h - 32 - li * 10, size: 8, font: cur.fonts.body, color: colour(MUTED) });
      });
      cur.y -= h + 36 + capLines * 10;
      cur.para(block.caption);
    } catch {
      await drawBlock(cur, { type: 'empty', text: block.empty });
    }
  }
}

function stampFooters(doc: PDFDocument, fonts: Fonts) {
  const pages = doc.getPages();
  pages.forEach((page, i) => {
    const label = `Page ${i + 1} of ${pages.length}`;
    page.drawLine({ start: { x: MARGIN, y: 28 }, end: { x: PAGE.w - MARGIN, y: 28 }, thickness: 0.5, color: colour(RULE) });
    page.drawText('SHIFTUP', { x: MARGIN, y: 14, size: 8, font: fonts.body, color: colour(MUTED) });
    const w = fonts.body.widthOfTextAtSize(label, 8);
    page.drawText(label, { x: PAGE.w - MARGIN - w, y: 14, size: 8, font: fonts.body, color: colour(MUTED) });
  });
}

export async function renderReportPdf(report: ReportDoc): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(plainReportText(report.title));
  doc.setAuthor('SHIFTUP');
  const fonts = await loadFonts(doc);
  let logo: Cursor['logo'] = null;
  try { logo = await doc.embedPng(readFileSync(logoPath())); } catch { logo = null; }
  const cur = new Cursor(doc, fonts, logo, { title: report.title, name: report.name, date: report.date });
  for (const block of report.blocks) await drawBlock(cur, block);
  stampFooters(doc, fonts);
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
