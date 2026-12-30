// Lists every word-level token changed under src/components/v6 and fails if any token
// looks like code (tags, braces, arrows, assignments, identifiers with dots/underscores/hyphens-in-attrs).
// Usage: node text-only-diff-check.js <base-rev>
const { execSync } = require('child_process');
const base = process.argv[2] || '80cd6216';
const out = execSync(`git diff -U0 --word-diff=porcelain ${base} -- src/components/v6`, { maxBuffer: 1e8 }).toString().split('\n');
let file = '', bad = 0, n = 0;
for (const l of out) {
  if (l.startsWith('+++ ')) { file = l.slice(6); continue; }
  if (!/^[-+][^-+]/.test(l) && !/^[-+]$/.test(l)) continue;
  n++;
  const tok = l.slice(1);
  if (/[<>{}]|=>|[A-Za-z]+=|data-|className|style|ease|duration|delay|\bgsap\b/.test(tok.replace(/Scores = £1/g, ''))) {
    console.log('REVIEW', file, l); bad++;
  }
}
console.log(`${n} changed tokens checked, ${bad} flagged`);
process.exit(bad ? 1 : 0);
