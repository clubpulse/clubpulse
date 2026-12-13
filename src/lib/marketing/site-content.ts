/* eslint-disable @typescript-eslint/no-explicit-any -- block shapes come from the design export JSON */
import data from './site-data.json';

// Copy and screens ported from the approved v6 design export. Image paths in the export are relative
// ("assets/photos/01.webp"); they live under /public/site.
export type Block = Record<string, any> & { isTitle?: boolean };
export type Screen = { label: string; short: string; color: string; d: string; desc: string; hud?: { l: string; v: string }[]; blocks: Block[] };
export type PageContent = {
  kind: 'pillar' | 'role'; accent: string; badge: string; h1a: string; h1b: string; photo: string; photoAlt: string;
  lede: string; bandEyebrow: string; bandTitle: string; steps: { n: string; t: string; b: string }[];
  appTitle: string; screens: Screen[]; phoneNav?: { label: string; d: string; idx?: number[]; on?: boolean }[];
  benefitsEyebrow: string; benefitsTitle: string; benefits: { tag?: string; t: string; b: string }[];
  crossover?: { role: string; href: string; color: string; t: string }[];
  safety?: boolean; safetyTitle?: string; safetyBody?: string; ctaTitle: string; priceTitle?: string; priceRole?: string; film?: boolean;
};
export type PriceCard = { name: string; price: string; per: string; desc: string; tier: string; cta: string; chip?: string; hasChip?: boolean; features: string[];
  bg: string; fg: string; muted: string; label: string; line: string; check: string; border: string; shadow: string; bar: string; btnBg: string; btnFg: string; btnBorder: string; chipBg: string; chipFg: string };

const d = data as any;
export const PAGES: Record<string, PageContent> = d.pages;
export const PRICING = d.pricing as Record<'players' | 'coaches' | 'parents', { cols: number; foot: string[]; cards: PriceCard[] }>;

/** "assets/photos/01.webp" -> "/site/photos/01.webp" */
export function asset(p?: string): string { return p ? `/site/${p.replace(/^assets\//, '')}` : ''; }

/** Old crossover links point at the design's .dc.html files. Map them to real routes. */
export function crossHref(h: string): string {
  const m = /SHIFTUP%20(\w+)\.dc\.html/.exec(h);
  return m ? `/roles/${m[1].toLowerCase()}` : '/';
}
