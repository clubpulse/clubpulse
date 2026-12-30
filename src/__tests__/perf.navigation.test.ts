import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(root, f), 'utf8');

describe('signed-in navigation stays instant', () => {
  it('does not block tab clicks on the dashboard or community layouts', () => {
    expect(read('src/app/(dashboard)/layout.tsx')).toContain('<Suspense');
    expect(read('src/app/(dashboard)/layout.tsx')).toContain('AppRouteSkeleton');
    expect(read('src/app/(dashboard)/community/layout.tsx')).toContain('<Suspense');
    expect(read('src/app/analyse/layout.tsx')).toContain('<Suspense');
  });

  it('paints a V6 skeleton on the heavy signed-in segments', () => {
    for (const file of [
      'src/app/(dashboard)/loading.tsx',
      'src/app/(dashboard)/community/loading.tsx',
      'src/app/(dashboard)/wellness/loading.tsx',
      'src/app/(dashboard)/academy/loading.tsx',
      'src/app/(dashboard)/marketplace/loading.tsx',
      'src/app/(dashboard)/coaching/loading.tsx',
      'src/app/(dashboard)/companion/loading.tsx',
      'src/app/(dashboard)/technique/loading.tsx',
      'src/app/analyse/loading.tsx',
    ]) {
      expect(existsSync(join(root, file))).toBe(true);
      expect(read(file)).toContain('AppRouteSkeleton');
    }
    const skel = read('src/components/layout/AppRouteSkeleton.tsx');
    expect(skel).toContain('#0A1024');
    expect(skel).toContain('#F5F4EF');
  });

  it('prefetches the sidebar, phone tabs and section tabs in full', () => {
    expect(read('src/components/layout/Sidebar.tsx')).toContain('prefetch={true}');
    expect(read('src/components/layout/BottomNav.tsx')).toContain('prefetch={true}');
    expect(read('src/components/layout/SectionTabs.tsx')).toContain('prefetch={true}');
  });

  it('loads Clip and Net Lab without pulling the analysis bundle into every page', () => {
    const page = read('src/app/analyse/page.tsx');
    expect(page).toContain("next/dynamic");
    expect(page).toContain('ClipWorkspace');
    expect(page).not.toContain("from '@/components/layout/DashboardShell'");
  });
});

describe('signed-in scrolling avoids compositor-heavy paint', () => {
  it('turns off blur, shine and looping icon motion inside the app shell', () => {
    const css = read('src/components/layout/app-v6.css');
    expect(css).toMatch(/\.app-v6 \.mg-card \{[^}]*backdrop-filter: none/);
    expect(css).toMatch(/\.app-v6 \.gl \{ animation: none/);
    expect(css).toContain('.app-v6 .mg-hero::before { background: #C6FF1A; opacity: .1; filter: none; animation: none; }');
  });
});
