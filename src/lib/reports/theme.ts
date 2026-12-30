// V8 report colours. Lime is an accent only, never text on a light page.

export const NAVY = '#0A1024';
export const IVORY = '#F5F4EF';
export const CARBON = '#101211';
export const FOREST = '#10251E';
export const LIME = '#C6FF1A';
export const CREAM = '#F0E2BE';
export const MUTED = '#3d4440';
export const RULE = '#d7d4cc';

export function hexRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 };
}
