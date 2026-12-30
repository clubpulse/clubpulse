/**
 * Hero visual registry. Every hero on the public site renders `<HeroVisual id="..." />`, so the visual can be swapped
 * without touching a page. To replace a composition with a permanent asset (owner footage, real analysis frames):
 *   1. add the optimised image under public/site/hero/ (strip EXIF and GPS, consented footage only),
 *   2. set the entry below to { src, alt, width, height }.
 * The page layout, headline, CTAs and the collision audit stay as they are. Null means the built-in composition renders.
 */
export type HeroAsset = { src: string; alt: string; width: number; height: number };

export const HERO_IDS = ['parents', 'academy', 'wellness', 'community'] as const;
export type HeroId = (typeof HERO_IDS)[number];

export const HERO_ASSET_OVERRIDES: Record<HeroId, HeroAsset | null> = {
  parents: null,
  academy: null,
  wellness: null,
  community: null,
};
