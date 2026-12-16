// The same check CI runs (npm run lint:emoji): no emoji in any UI source or content file.
import { execFileSync } from 'child_process';
const hits = (text: string): Array<{ line: number; ch: string }> => JSON.parse(execFileSync('node', ['scripts/check-emoji.mjs', '--stdin'], { cwd: process.cwd(), input: text }).toString());

describe('no emoji anywhere in SHIFTUP', () => {
  it('the repo-wide check passes', () => {
    expect(() => execFileSync('node', ['scripts/check-emoji.mjs'], { cwd: process.cwd(), stdio: 'pipe' })).not.toThrow();
  });
  it('the checker catches emoji, flags and variation selectors, and allows typographic marks', () => {
    const findEmoji = hits;
    const cp = (...n: number[]) => String.fromCodePoint(...n);
    expect(findEmoji(`a ${cp(0x1f3cf)} b`)).toHaveLength(1);
    expect(findEmoji(`a ${cp(0x2b50)}`)).toHaveLength(1);
    expect(findEmoji(`a ${cp(0x26a0, 0xfe0f)}`).length).toBeGreaterThan(0);
    expect(findEmoji(`a ${cp(0x1f1e6, 0x1f1fa)}`).length).toBeGreaterThan(0);
    expect(findEmoji(`a ${cp(0x1f3f4, 0xe0067, 0xe0062)}`).length).toBeGreaterThan(0);
    expect(findEmoji(`a ${cp(0xa9)} ${cp(0x2197)} ${cp(0x25b6)} → ✓`)).toHaveLength(0);
  });
});
