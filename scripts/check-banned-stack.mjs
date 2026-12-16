#!/usr/bin/env node
// CI lint: RTM (RTMDet and RTMPose) is the only pose and detection stack. Fails when the retired pose library comes back:
// as a dependency, an import, a model or wasm URL, a pip requirement, or a mention in any tracked file.
// The word is built from two halves so this file does not trip its own check.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const WORD = ['media', 'pipe'].join('');
const RE = new RegExp(WORD, 'i');

export function findBanned(text) {
  const hits = [];
  text.split('\n').forEach((line, i) => { if (RE.test(line)) hits.push({ line: i + 1, text: line.trim().slice(0, 120) }); });
  return hits;
}

if (process.argv[2] === '--stdin') {
  // Used by the unit test: prints the hits for text on stdin as JSON
  console.log(JSON.stringify(findBanned(readFileSync(0, 'utf8'))));
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean);
  let bad = 0, scanned = 0;
  for (const f of files) {
    let buf;
    try { buf = readFileSync(f); } catch { continue; }
    if (buf.includes(0)) continue; // binary
    scanned++;
    for (const h of findBanned(buf.toString('utf8'))) { console.error(`${f}:${h.line}  ${h.text}`); bad++; }
  }
  if (bad) { console.error(`\n${bad} reference(s) to the retired pose library. RTMDet and RTMPose are the only pose and detection stack.`); process.exit(1); }
  console.log(`No retired pose library in ${scanned} files.`);
}
