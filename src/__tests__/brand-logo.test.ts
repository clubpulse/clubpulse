/** @jest-environment node */
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BrandLogo as Logo, type BrandLogoVariant, type BrandLogoTone } from '@/components/brand/BrandLogo';

const BrandLogo = (p: { variant?: BrandLogoVariant; tone?: BrandLogoTone; height?: number }) => createElement(Logo, p);
const OFFICIAL = '/brand/logo-horizontal_colour-on-dark.svg';

describe('BrandLogo uses the official kit artwork', () => {
  it.each([16, 20, 28, 30, 32, 34, 40, 60, 90])('horizontal at %ipx is the official dotted-ring lockup', (h) => {
    const html = renderToStaticMarkup(BrandLogo({ variant: 'horizontal', height: h }));
    expect(html).toContain(`src="${OFFICIAL}"`);
    expect(html).not.toMatch(/compact/);
  });
  it('keeps the 120px minimum width', () => {
    expect(renderToStaticMarkup(BrandLogo({height: 10}))).toMatch(/width="120"/);
  });
  it('light tone uses the light kit file', () => {
    expect(renderToStaticMarkup(BrandLogo({tone: 'light'}))).toContain('/brand/logo-horizontal_colour-on-light.svg');
  });
  it('symbol is dotted from 40px up and only a favicon below', () => {
    expect(renderToStaticMarkup(BrandLogo({variant: 'symbol', height: 48}))).toContain('/brand/symbol_colour-on-dark.svg');
    expect(renderToStaticMarkup(BrandLogo({variant: 'symbol', height: 24}))).toContain('/brand/favicon.svg');
  });
});

describe('no compact logo anywhere', () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  it('source never references logo-horizontal-compact or symbol-compact', () => {
    const bad = walk(join(process.cwd(), 'src')).filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes('__tests__')).filter((f) => /logo-horizontal-compact|symbol-compact/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
  it('the compact files are gone from public/brand (favicons stay)', () => {
    const files = readdirSync(join(process.cwd(), 'public/brand'));
    expect(files.filter((f) => /compact/.test(f))).toEqual([]);
    expect(files).toContain('favicon.svg');
  });
  it('the debut card embeds the official artwork', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/api/debut-card/[userId]/route.ts'), 'utf8');
    expect(src).toContain('viewBox="12.0 -8.0 998.0 252.0"');
  });
});

describe('header logo is big enough for the dotted ring to stay clear', () => {
  const widthOf = (h: number) => Number(/width="(\d+)"/.exec(renderToStaticMarkup(BrandLogo({ variant: 'horizontal', height: h })))?.[1]);
  const nav = readFileSync(join(process.cwd(), 'src/components/marketing/MarketingNav.tsx'), 'utf8');
  const css = readFileSync(join(process.cwd(), 'src/components/site/site.css'), 'utf8');

  it('nav logo is at least 140px wide on desktop (40px high, about 159px)', () => {
    const h = Number(/<BrandLogo variant="horizontal" height=\{(\d+)\}/.exec(nav)?.[1]);
    expect(h).toBeGreaterThanOrEqual(40);
    expect(widthOf(h)).toBeGreaterThanOrEqual(140);
  });
  it('nav logo stays at least 140px wide (36px high, about 143px) on phones', () => {
    const m = /\.su-nav-logo img \{ width: (\d+)px !important; height: (\d+)px !important; \}/.exec(css);
    expect(Number(m?.[1])).toBeGreaterThanOrEqual(140);
    expect(Number(m?.[2])).toBeGreaterThanOrEqual(36);
  });
  it('footer and legal headers use the larger size too', () => {
    for (const f of ['src/components/marketing/MarketingFooter.tsx']) {
      const h = Number(/<BrandLogo variant="horizontal" height=\{(\d+)\}/.exec(readFileSync(join(process.cwd(), f), 'utf8'))?.[1]);
      expect(widthOf(h)).toBeGreaterThanOrEqual(140);
    }
  });
  // Legal pages now take their header from the public shell (CR-E), so the logo size is the shell's: 36px high image, about 143px wide.
  it('legal pages render inside the public shell, whose nav logo is at least 36px high', () => {
    expect(readFileSync(join(process.cwd(), 'src/components/public/pages/system/LegalDoc.tsx'), 'utf8')).toContain('<PublicShell>');
    expect(readFileSync(join(process.cwd(), 'src/components/public/public.css'), 'utf8')).toMatch(/\.pub-nav-logo img\{display:block;height:36px/);
  });
});
