// Pure report documents. Builders fill this; the PDF renderer draws it. Tests read the model, not the bytes.

export type ReportStill = { label: string; jpeg: Uint8Array | null; caption?: string; lookFor?: string; time?: string };

export type ReportBlock =
  | { type: 'verdict'; text: string }
  | { type: 'stat'; label: string; value: string; note?: string }
  | { type: 'heading'; text: string }
  | { type: 'para'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'bars'; items: Array<{ label: string; value: number }> }
  | { type: 'scale'; mark: number | null; average: number | null; last?: number | null; note: string }
  | { type: 'worm'; marks: Array<number | null>; rolling: Array<number | null>; bestIndex: number; latestIndex: number; note: string }
  | { type: 'skills'; series: Array<{ label: string; scores: Array<number | null> }> }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'stills'; items: ReportStill[]; empty: string; compact?: boolean }
  | { type: 'pair'; left: ReportStill; right: ReportStill; caption: string; empty: string }
  | { type: 'break' }
  | { type: 'empty'; text: string };

export type ReportDoc = {
  kind: string;
  title: string;
  name: string;
  date: string;
  filename: string;
  blocks: ReportBlock[];
};

export function reportPlainText(doc: ReportDoc): string {
  const parts = [doc.title, doc.name, doc.date];
  for (const b of doc.blocks) {
    if (b.type === 'stat') parts.push(b.label, b.value, b.note ?? '');
    else if (b.type === 'heading' || b.type === 'para' || b.type === 'empty' || b.type === 'verdict') parts.push(b.text);
    else if (b.type === 'list') parts.push(...b.items);
    else if (b.type === 'bars') parts.push(...b.items.map((i) => `${i.label} ${i.value}`));
    else if (b.type === 'scale') parts.push(b.note, String(b.mark ?? 'n/c'), String(b.average ?? ''));
    else if (b.type === 'worm') parts.push(b.note, ...b.marks.map((m) => (m == null ? 'n/c' : String(m))));
    else if (b.type === 'skills') parts.push(...b.series.map((s) => s.label));
    else if (b.type === 'table') parts.push(...b.headers, ...b.rows.flat());
    else if (b.type === 'stills') parts.push(b.empty, ...b.items.flatMap((i) => [i.label, i.caption ?? '', i.lookFor ?? '', i.time ?? '']));
    else if (b.type === 'pair') parts.push(b.caption, b.empty, b.left.label, b.right.label, b.left.caption ?? '', b.right.caption ?? '');
  }
  return parts.filter(Boolean).join('\n');
}
