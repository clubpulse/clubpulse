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
    this.page.drawRectangle({ x: 0, y: PAGE.h - 78, width: PAGE.w, height: 78, color: colour(NAVY) });
    this.page.drawRectangle({ x: 0, y: PAGE.h - 82, width: PAGE.w, height: 4, color: colour(LIME) });
    if (this.logo) {
      const h = 28;
      const w = (this.logo.width / this.logo.height) * h;
      this.page.drawImage(this.logo, { x: MARGIN, y: PAGE.h - 52, width: w, height: h });
    }
    this.page.drawText(plainReportText(this.meta.title), { x: MARGIN, y: PAGE.h - 70, size: 11, font: this.fonts.body, color: colour(IVORY) });
    const right = `${plainReportText(this.meta.name)}  ${plainReportText(this.meta.date)}`;
    const rw = this.fonts.body.widthOfTextAtSize(right, 10);
    this.page.drawText(right, { x: PAGE.w - MARGIN - rw, y: PAGE.h - 48, size: 10, font: this.fonts.body, color: colour(IVORY) });
    this.y = PAGE.h - 104;
    this.page.drawRectangle({ x: 0, y: 0, width: PAGE.w, height: PAGE.h - 82, color: colour(IVORY) });
    // redraw header on top of the ivory fill
    this.page.drawRectangle({ x: 0, y: PAGE.h - 78, width: PAGE.w, height: 78, color: colour(NAVY) });
    this.page.drawRectangle({ x: 0, y: PAGE.h - 82, width: PAGE.w, height: 4, color: colour(LIME) });
    if (this.logo) {
      const h = 28;
      const w = (this.logo.width / this.logo.height) * h;
      this.page.drawImage(this.logo, { x: MARGIN, y: PAGE.h - 52, width: w, height: h });
    }
    this.page.drawText(plainReportText(this.meta.title), { x: MARGIN, y: PAGE.h - 70, size: 11, font: this.fonts.body, color: colour(IVORY) });
    this.page.drawText(right, { x: PAGE.w - MARGIN - rw, y: PAGE.h - 48, size: 10, font: this.fonts.body, color: colour(IVORY) });
  }

  ensure(need: number) {
    if (this.y - need > 48) return;
    this.page = this.doc.addPage([PAGE.w, PAGE.h]);
    this.y = PAGE.h;
    this.header();
  }

  heading(text: string) {
    this.ensure(28);
    this.page.drawText(plainReportText(text), { x: MARGIN, y: this.y - 16, size: 16, font: this.fonts.displayBold, color: colour(CARBON) });
    this.y -= 28;
  }

  para(text: string, size = 11) {
    const lines = wrap(text, this.fonts.body, size, CONTENT_W);
    for (const line of lines) {
      this.ensure(16);
      this.page.drawText(line, { x: MARGIN, y: this.y - 12, size, font: this.fonts.body, color: colour(CARBON) });
      this.y -= 16;
    }
    this.y -= 4;
  }

  muted(text: string) {
    const lines = wrap(text, this.fonts.body, 10, CONTENT_W);
    for (const line of lines) {
      this.ensure(14);
      this.page.drawText(line, { x: MARGIN, y: this.y - 11, size: 10, font: this.fonts.body, color: colour(MUTED) });
      this.y -= 14;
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

async function drawBlock(cur: Cursor, block: ReportBlock) {
  if (block.type === 'heading') { cur.heading(block.text); return; }
  if (block.type === 'para') { cur.para(block.text); return; }
  if (block.type === 'empty') {
    cur.ensure(48);
    cur.page.drawRectangle({ x: MARGIN, y: cur.y - 44, width: CONTENT_W, height: 44, color: colour('#ffffff'), borderColor: colour(RULE), borderWidth: 1 });
    cur.page.drawText(plainReportText(block.text), { x: MARGIN + 12, y: cur.y - 26, size: 11, font: cur.fonts.body, color: colour(MUTED) });
    cur.y -= 56;
    return;
  }
  if (block.type === 'stat') {
    cur.ensure(64);
    cur.muted(block.label);
    cur.page.drawText(plainReportText(block.value), { x: MARGIN, y: cur.y - 28, size: 32, font: cur.fonts.displayBold, color: colour(FOREST) });
    cur.y -= 36;
    if (block.note) cur.muted(block.note);
    cur.y -= 6;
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
      cur.page.drawText(plainReportText(item.label), { x: MARGIN, y: cur.y - 12, size: 10, font: cur.fonts.body, color: colour(CARBON) });
      const barW = 220;
      const x = MARGIN + 180;
      cur.page.drawRectangle({ x, y: cur.y - 14, width: barW, height: 8, color: colour(RULE) });
      cur.page.drawRectangle({ x, y: cur.y - 14, width: Math.max(2, (item.value / max) * barW), height: 8, color: colour(FOREST) });
      cur.page.drawText(String(item.value), { x: x + barW + 8, y: cur.y - 12, size: 10, font: cur.fonts.displayBold, color: colour(CARBON) });
      cur.y -= 20;
    }
    cur.y -= 6;
    return;
  }
  if (block.type === 'table') {
    const cols = block.headers.length || 1;
    const colW = CONTENT_W / cols;
    cur.ensure(22);
    block.headers.forEach((h, i) => {
      cur.page.drawText(plainReportText(h), { x: MARGIN + i * colW, y: cur.y - 12, size: 9, font: cur.fonts.bodyBold, color: colour(MUTED) });
    });
    cur.y -= 18;
    for (const row of block.rows) {
      cur.ensure(18);
      row.forEach((cell, i) => {
        const text = plainReportText(cell).slice(0, 36);
        cur.page.drawText(text, { x: MARGIN + i * colW, y: cur.y - 11, size: 9, font: cur.fonts.body, color: colour(CARBON) });
      });
      cur.y -= 16;
    }
    cur.y -= 8;
    return;
  }
  if (block.type === 'stills') {
    const usable = block.items.filter((s) => s.jpeg);
    if (!usable.length) {
      await drawBlock(cur, { type: 'empty', text: block.empty });
      return;
    }
    const w = 150;
    let x = MARGIN;
    let rowH = 0;
    for (const still of usable) {
      try {
        const img = await cur.doc.embedJpg(still.jpeg as Uint8Array);
        const h = (img.height / img.width) * w;
        if (x + w > PAGE.w - MARGIN) { cur.y -= rowH + 22; x = MARGIN; rowH = 0; }
        cur.ensure(h + 28);
        cur.page.drawImage(img, { x, y: cur.y - h - 16, width: w, height: h });
        cur.page.drawText(plainReportText(still.label), { x, y: cur.y - h - 28, size: 9, font: cur.fonts.body, color: colour(CARBON) });
        rowH = Math.max(rowH, h + 20);
        x += w + 12;
      } catch {
        cur.para(`${still.label}: still could not be drawn.`);
      }
    }
    cur.y -= rowH + 12;
  }
}

export async function renderReportPdf(report: ReportDoc): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(plainReportText(report.title));
  doc.setAuthor('SHIFTUP');
  const fonts = await loadFonts(doc);
  let logo: Cursor['logo'] = null;
  try { logo = await doc.embedPng(readFileSync(logoPath())); } catch { logo = null; }
  const cur = new Cursor(doc, fonts, logo, { title: report.title, name: report.name, date: report.date });
  cur.heading(report.title);
  for (const block of report.blocks) await drawBlock(cur, block);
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
