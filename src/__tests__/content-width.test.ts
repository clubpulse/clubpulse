import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('desktop content width', () => {
  it('the signed-in canvas sits in a calm 1080px column, aligned with the top bar, and keeps its mobile padding', () => {
    const css = read('src/components/layout/app-v6.css');
    const rule = css.split('\n').find((l) => l.startsWith('.app-v6 .app-content {')) ?? '';
    expect(rule).toMatch(/width: 100%/);
    expect(rule).toMatch(/max-width: 1080px/);
    expect(rule).toMatch(/margin-inline: auto/);
    expect(rule).not.toMatch(/1400px/);
    expect(css).toMatch(/@media \(min-width: 768px\) \{\s*\.app-v6 \.app-topbar \{ padding-left: max\(32px, calc\(\(100% - 1080px\) \/ 2 \+ 32px\)\)/);
    expect(css).toMatch(/@media \(max-width: 767px\)[\s\S]*\.app-v6 \.app-content \{ max-width: none; margin-inline: 0; padding: 0 18px calc\(128px \+ env\(safe-area-inset-bottom\)\); gap: 14px; \}/);
  });

  it('page wrappers no longer cap themselves at 980 px', () => {
    for (const file of ['src/components/pillars/AnalysisLead.tsx', 'src/components/academy/Catalogue.tsx', 'src/app/(dashboard)/form-guide/page.tsx', 'src/app/(dashboard)/loading.tsx']) {
      expect(read(file)).not.toMatch(/maxWidth: ?'?980/);
    }
  });
});
