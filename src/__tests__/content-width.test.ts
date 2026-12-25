import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('desktop content width', () => {
  it('the content column fills the main column, in line with the top bar, and keeps its mobile padding', () => {
    const css = read('src/components/layout/app-v6.css');
    const rule = css.split('\n').find((l) => l.startsWith('.app-v6 .app-content {')) ?? '';
    expect(rule).toMatch(/width: 100%/);
    expect(rule).toMatch(/max-width: none/);
    expect(rule).not.toMatch(/1400px/);
    expect(css).toMatch(/@media \(max-width: 767px\)[\s\S]*\.app-v6 \.app-content \{ padding: 0 18px calc\(96px \+ env\(safe-area-inset-bottom\)\); gap: 14px; \}/);
  });

  it('page wrappers no longer cap themselves at 980 px', () => {
    for (const file of ['src/components/pillars/AnalysisLead.tsx', 'src/components/academy/Catalogue.tsx', 'src/app/(dashboard)/form-guide/page.tsx', 'src/app/(dashboard)/loading.tsx']) {
      expect(read(file)).not.toMatch(/maxWidth: ?'?980/);
    }
  });
});
