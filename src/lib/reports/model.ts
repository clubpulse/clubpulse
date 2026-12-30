// Pure report documents. Builders fill this; the PDF renderer draws it. Tests read the model, not the bytes.

export type ReportStill = { label: string; jpeg: Uint8Array | null; caption?: string; lookFor?: string; time?: string; measure?: string };

export type ReportBlock =
  | { type: 'verdict'; text: string }
  | { type: 'stat'; label: string; value: string; note?: string }
  | { type: 'heading'; text: string }
  | { type: 'para'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'bars'; items: Array<{ label: string; value: number }>; average?: number | null; averageLabel?: string }
  | { type: 'scale'; mark: number | null; average: number | null; last?: number | null; averageLabel?: string; note: string }
  | { type: 'worm'; marks: Array<number | null>; rolling: Array<number | null>; bestIndex: number; latestIndex: number; note: string }
  | { type: 'skills'; series: Array<{ label: string; scores: Array<number | null> }> }
  | { type: 'table'; headers: string[]; rows: string[][]; sparks?: number[][] }
  | { type: 'stills'; items: ReportStill[]; empty: string; compact?: boolean }
  | { type: 'strip'; items: ReportStill[]; empty: string }
  | { type: 'pair'; left: ReportStill; right: ReportStill; caption: string; empty: string; maxH?: number }
  | { type: 'pitch'; balls: Array<{ label: string; line: string | null; length: string | null; wicket: boolean; runs?: number; pitch: { x: number; y: number } | null }>; outcomes?: Array<{ length: string; balls: string; runs: string; wickets: string }>; speeds?: number[] }
  | { type: 'break' }
  | { type: 'empty'; text: string };

export type ReportDoc = {
  kind: string;
  title: string;
  name: string;
  date: string;
  filename: string;
  confidential?: boolean;
  blocks: ReportBlock[];
};

export function reportPlainText(doc: ReportDoc): string {
  const parts = [doc.title, doc.name, doc.date];
  for (const b of doc.blocks) {
    if (b.type === 'stat') parts.push(b.label, b.value, b.note ?? '');
    else if (b.type === 'heading' || b.type === 'para' || b.type === 'empty' || b.type === 'verdict') parts.push(b.text);
    else if (b.type === 'list') parts.push(...b.items);
    else if (b.type === 'bars') parts.push(...b.items.map((i) => `${i.label} ${i.value}`), b.average == null ? '' : `${b.averageLabel ?? 'Average'} ${b.average}`);
    else if (b.type === 'scale') parts.push(b.note, String(b.mark ?? 'n/c'), String(b.average ?? ''));
    else if (b.type === 'worm') parts.push(b.note, ...b.marks.map((m) => (m == null ? 'n/c' : String(m))));
    else if (b.type === 'skills') parts.push(...b.series.map((s) => s.label));
    else if (b.type === 'table') parts.push(...b.headers, ...b.rows.flat());
    else if (b.type === 'stills' || b.type === 'strip') parts.push(b.empty, ...b.items.flatMap((i) => [i.label, i.caption ?? '', i.lookFor ?? '', i.time ?? '', i.measure ?? '']));
    else if (b.type === 'pair') parts.push(b.caption, b.empty, b.left.label, b.right.label, b.left.caption ?? '', b.right.caption ?? '');
    else if (b.type === 'pitch') parts.push(...b.balls.map((ball) => `${ball.label} ${ball.line ?? 'n/c'} ${ball.length ?? 'n/c'}`), ...(b.outcomes ?? []).flatMap((row) => [row.length, row.balls, row.runs, row.wickets]), ...(b.speeds ?? []).map(String));
  }
  return parts.filter(Boolean).join('\n');
}
