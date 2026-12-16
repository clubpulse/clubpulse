// Which picture a device gets. "full": the live 3D scene with shadows and bloom. "lite": the same scene, cheaper (no bloom, smaller shadows,
// pixel ratio 1.25). "still": no WebGL work at all, the pre-rendered still of the same scene with the data drawn over it.
export type Tier = 'full' | 'lite' | 'still';
export type Probe = { webgl2: boolean; memoryGb?: number; cores?: number; software?: boolean; reducedData?: boolean; force?: Tier | null };

export function pickTier(p: Probe): Tier {
  if (p.force) return p.force;
  if (!p.webgl2 || p.software) return 'still';
  if (p.memoryGb != null && p.memoryGb <= 2) return 'still';
  if (p.reducedData) return 'lite';
  if ((p.memoryGb != null && p.memoryGb <= 4) || (p.cores != null && p.cores <= 4)) return 'lite';
  return 'full';
}

/** Pixel ratio, capped at 2 as the brief asks (and lower on the lite tier). */
export const pixelRatio = (dpr: number, tier: Tier) => Math.min(tier === 'lite' ? 1.25 : 2, Math.max(1, dpr));
