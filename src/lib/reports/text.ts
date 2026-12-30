// Plain report text. PDFs and buttons never carry emoji or symbol icons.

const EMOJI = /\p{Extended_Pictographic}|\p{Emoji_Presentation}|[\u{1F300}-\u{1FAFF}]/gu;
const SYMBOLS = /[★☆✓✔✗✘●○◆◇▶►◀◄→←↑↓↔■□▪▫]/g;

export function plainReportText(value: unknown, fallback = ''): string {
  const raw = typeof value === 'string' ? value : value == null ? '' : String(value);
  const cleaned = raw.replace(EMOJI, '').replace(SYMBOLS, '').replace(/\s+/g, ' ').trim();
  return cleaned || fallback;
}

export function hasForbiddenMarks(value: string): boolean {
  EMOJI.lastIndex = 0;
  SYMBOLS.lastIndex = 0;
  return EMOJI.test(value) || SYMBOLS.test(value);
}

export function dayLabel(iso: string | null | undefined): string {
  if (!iso) return 'Date not saved';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function fileSafe(name: string): string {
  return plainReportText(name, 'report').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'report';
}
