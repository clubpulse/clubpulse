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
