/** @jest-environment jsdom */
import { fitToPanel, type OverlayPoint } from '@/lib/analysis/pose-overlay';
import { L } from '@/lib/analysis/pose-metrics';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

function tinyBatter(): OverlayPoint[] {
  const pts: OverlayPoint[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  const set = (i: number, x: number, y: number) => { pts[i] = { x, y, visibility: 1 }; };
  set(L.nose, 80, 40); set(L.lShoulder, 70, 60); set(L.rShoulder, 90, 60); set(L.lHip, 72, 100); set(L.rHip, 88, 100);
  set(L.lKnee, 72, 130); set(L.rKnee, 88, 130); set(L.lAnkle, 72, 160); set(L.rAnkle, 88, 160);
  return pts;
}

describe('V6 polish', () => {
  it('fits a small off-centre batter into the middle of the panel', () => {
    const out = fitToPanel(tinyBatter(), 400, 500);
    const ys = [out[L.nose].y, out[L.lAnkle].y];
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(500 * 0.6);
    expect(Math.min(...ys)).toBeGreaterThan(0);
    expect(Math.max(...ys)).toBeLessThan(500);
  });

  it('has no bare details disclosure left in the three screens', () => {
    expect(read('src/components/academy/CoachDesk.tsx')).not.toMatch(/<details|<summary/);
    const analyse = read('src/components/analyse/AnalyseClient.tsx');
    expect(analyse).not.toMatch(/<summary[^>]*>More detail/);
  });

  it('keeps the skeleton off the video', () => {
    expect(read('src/components/analyse/SkeletonBeside.tsx')).toMatch(/<canvas/);
    expect(read('src/components/analyse/SkeletonBeside.tsx')).not.toMatch(/position:\s*'absolute'/);
  });
});

describe('side by side panels', () => {
  it('keeps the clean clip and skeleton in two columns at every width, never stacked', () => {
    const analyse = read('src/components/analyse/AnalyseClient.tsx');
    expect(analyse).toMatch(/grid-cols-2 gap-2 sm:gap-3/);
    expect(analyse).not.toMatch(/showSkeleton ? 'sm:grid-cols-2'/);
    const beside = read('src/components/analyse/SkeletonBeside.tsx');
    expect(beside).toMatch(/repeat\(2, minmax\(0, 1fr\)\)/);
    expect(beside).not.toMatch(/auto-fit/);
  });
});
