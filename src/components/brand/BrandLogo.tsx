import type { CSSProperties } from 'react';

// The SHIFTUP logo. One component so every header, footer and sign-in page uses the same artwork.
// "compact" swaps the dotted ring for a solid ring so the mark stays sharp below about 40px tall;
// the dotted versions are for larger placements.
export type BrandLogoVariant = 'horizontal' | 'compact' | 'symbol' | 'symbol-compact' | 'stacked';

const ARTWORK: Record<BrandLogoVariant, { src: string; ratio: number }> = {
  horizontal: { src: '/brand/shiftup-horizontal.svg', ratio: 970 / 224 },
  compact: { src: '/brand/shiftup-horizontal-compact.svg', ratio: 966 / 220 },
  symbol: { src: '/brand/shiftup-symbol.svg', ratio: 1 },
  'symbol-compact': { src: '/brand/shiftup-symbol-compact.svg', ratio: 1 },
  stacked: { src: '/brand/shiftup-stacked.svg', ratio: 344 / 299 },
};

export function BrandLogo({
  variant = 'compact',
  height = 32,
  className,
  style,
}: {
  variant?: BrandLogoVariant;
  height?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const { src, ratio } = ARTWORK[variant];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static SVG artwork, nothing to optimise
    <img
      src={src}
      alt="SHIFTUP"
      height={height}
      width={Math.round(height * ratio)}
      className={className}
      style={{ display: 'block', height, width: 'auto', ...style }}
    />
  );
}
