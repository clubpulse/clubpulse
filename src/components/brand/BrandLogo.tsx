import type { CSSProperties } from 'react';

// The SHIFTUP logo. One component so every header, footer and sign-in page uses the same artwork,
// and so the December 2026 size rules cannot be broken by a caller.
//
// The wordmark is outlined artwork inside the SVG files in /public/brand. Never retype it as text.
//
// Rules enforced here:
//  - horizontal lockup is never narrower than 120px
//  - stacked lockup is never narrower than 96px, which keeps its ring at 40px or more
//  - the dotted ring is only used when the ring is at least 40px tall; below that the solid ring cut is used
//  - clear space equal to the lime ball width (about 0.2 of the lockup height) when `clearSpace` is set
//  - `tone` picks the artwork for the surface: "dark" for Ink and other dark surfaces, "light" for light ones
export type BrandLogoVariant = 'horizontal' | 'stacked' | 'symbol';
export type BrandLogoTone = 'dark' | 'light';

const MIN_RING = 40;
const MIN_HORIZONTAL_WIDTH = 120;
const MIN_STACKED_WIDTH = 96;
const MIN_SYMBOL = 16;

// Aspect ratios (width / height) of the SVG files and how much of the height the ring takes up.
const HORIZONTAL = { ratio: 998 / 252, ringShare: 166 / 252 };
const HORIZONTAL_COMPACT = { ratio: 966 / 220, ringShare: 165 / 220 };
const STACKED = { ratio: 372 / 327, ringShare: 166 / 327 };
const SYMBOL = { ratio: 1, ringShare: 166 / 194 };

function pick(variant: BrandLogoVariant, tone: BrandLogoTone, height: number): { src: string; ratio: number; width: number; height: number } {
  if (variant === 'symbol') {
    const size = Math.max(height, MIN_SYMBOL);
    const dotted = size * SYMBOL.ringShare >= MIN_RING;
    const name = dotted ? `symbol_colour-on-${tone}` : `symbol-compact_colour-on-${tone}`;
    return { src: `/brand/${name}.svg`, ratio: SYMBOL.ratio, width: size, height: size };
  }
  if (variant === 'stacked') {
    const width = Math.max(height * STACKED.ratio, MIN_STACKED_WIDTH);
    return { src: `/brand/logo-stacked_colour-on-${tone}.svg`, ratio: STACKED.ratio, width, height: width / STACKED.ratio };
  }
  const bigEnough = Math.max(height, MIN_HORIZONTAL_WIDTH / HORIZONTAL.ratio) * HORIZONTAL.ringShare >= MIN_RING;
  const spec = bigEnough ? HORIZONTAL : HORIZONTAL_COMPACT;
  const width = Math.max(height * spec.ratio, MIN_HORIZONTAL_WIDTH);
  const name = bigEnough ? `logo-horizontal_colour-on-${tone}` : `logo-horizontal-compact_colour-on-${tone}`;
  return { src: `/brand/${name}.svg`, ratio: spec.ratio, width, height: width / spec.ratio };
}

export function BrandLogo({
  variant = 'horizontal',
  tone = 'dark',
  height = 32,
  clearSpace = false,
  className,
  style,
}: {
  variant?: BrandLogoVariant;
  tone?: BrandLogoTone;
  /** Wanted height in px. Raised if needed to meet the minimum width for the lockup. */
  height?: number;
  /** Add the required clear space (the lime ball's width) on every side. */
  clearSpace?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const art = pick(variant, tone, height);
  const w = Math.round(art.width);
  const h = Math.round(art.height);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static SVG artwork, nothing to optimise
    <img
      src={art.src}
      alt="SHIFTUP"
      width={w}
      height={h}
      className={className}
      style={{ display: 'block', width: w, height: h, padding: clearSpace ? Math.round(h * 0.2) : undefined, boxSizing: 'content-box', ...style }}
    />
  );
}
