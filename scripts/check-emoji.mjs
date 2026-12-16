#!/usr/bin/env node
// CI lint: fails when an emoji appears in any UI source or content file. SHIFTUP draws animated vector icons
// (Glyph) instead. Icons are written by name, for example <Glyph e="trophy" />, never as an emoji character.
//
// Scope: every tracked source, content, data, template and SQL file (seed and test SQL included). Migrations and
// rollbacks dated before HISTORY_CUTOFF are applied history and are left alone; the stored icon values they
// seeded are converted by 20261216000002_icons_by_name.sql. Every newer migration or rollback is scanned, so a
// stored emoji cannot come back.
// Allowed typographic marks: © ↗ ↩ ▶ ◀ ℹ (text, with no emoji presentation selector).
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const EXT = /\.(ts|tsx|js|jsx|mjs|cjs|json|md|mdx|css|html|txt|yml|yaml|sql)$/;
const SKIP = /^(node_modules\/|expo\/node_modules\/|\.next\/|package-lock\.json$|expo\/package-lock\.json$|\.github\/pull_request_template)/;
// Migration and rollback files with a version below this are already applied; they cannot be edited.
const HISTORY_CUTOFF = '20261216';
const isHistory = (f) => {
  const m = /^supabase\/(?:migrations|rollbacks)\/(\d{8})/.exec(f);
  return !!m && m[1] < HISTORY_CUTOFF;
};
const ALLOWED = new Set(['©', '↗', '↩', '▶', '◀', 'ℹ']);
const VS16 = String.fromCodePoint(0xfe0f);
const RE = new RegExp('[\\u{E0000}-\\u{E007F}]|\\p{Regional_Indicator}|\\p{Emoji_Presentation}|\\p{Extended_Pictographic}|' + VS16, 'gu');

export function findEmoji(text) {
  const hits = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(RE)) {
      const ch = m[0];
      if (ALLOWED.has(ch) && line[m.index + ch.length] !== VS16) continue;
      if (ch === VS16 && ALLOWED.has(line[m.index - 1] ?? '') === false && !/\p{Extended_Pictographic}/u.test(line[m.index - 1] ?? '')) { hits.push({ line: i + 1, ch: 'U+FE0F' }); continue; }
      if (ch === VS16) { if (ALLOWED.has(line[m.index - 1])) hits.push({ line: i + 1, ch: line[m.index - 1] + ch }); continue; }
      hits.push({ line: i + 1, ch });
    }
  });
  return hits;
}

if (process.argv[2] === '--stdin') {
  // Used by the unit test: prints the hits for text on stdin as JSON
  const text = readFileSync(0, 'utf8');
  console.log(JSON.stringify(findEmoji(text)));
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter((f) => f && EXT.test(f) && !SKIP.test(f) && !isHistory(f));
  let bad = 0;
  for (const f of files) {
    let text;
    try { text = readFileSync(f, 'utf8'); } catch { continue; }
    for (const h of findEmoji(text)) { console.error(`${f}:${h.line}  emoji ${h.ch}`); bad++; }
  }
  if (bad) { console.error(`\n${bad} emoji found. Use <Glyph e="name" /> (an animated vector icon) or remove it.`); process.exit(1); }
  console.log(`No emoji in ${files.length} files.`);
}
