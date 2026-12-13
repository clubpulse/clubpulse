// The plans people can buy on the web. Prices are whole pence and are the only place they are written down
// for checkout. Free plans cost nothing and never reach Square.

export type PlanRole = 'player' | 'coach' | 'parent';
export type PlanDef = { role: PlanRole; key: string; label: string; pence: number; squarePlanEnv: string; squareClubPlanEnv: string };

export const PLANS: PlanDef[] = [
  { role: 'player', key: 'pro', label: 'Pro', pence: 999, squarePlanEnv: 'SQUARE_PLAN_PLAYER_PRO', squareClubPlanEnv: 'SQUARE_PLAN_PLAYER_PRO_CLUB' },
  { role: 'player', key: 'elite', label: 'Elite', pence: 1499, squarePlanEnv: 'SQUARE_PLAN_PLAYER_ELITE', squareClubPlanEnv: 'SQUARE_PLAN_PLAYER_ELITE_CLUB' },
  { role: 'player', key: 'legend', label: 'Legend', pence: 1999, squarePlanEnv: 'SQUARE_PLAN_PLAYER_LEGEND', squareClubPlanEnv: 'SQUARE_PLAN_PLAYER_LEGEND_CLUB' },
  { role: 'coach', key: 'pro', label: 'Coach Pro', pence: 999, squarePlanEnv: 'SQUARE_PLAN_COACH_PRO', squareClubPlanEnv: 'SQUARE_PLAN_COACH_PRO_CLUB' },
  { role: 'coach', key: 'academy', label: 'Coach Academy', pence: 1499, squarePlanEnv: 'SQUARE_PLAN_COACH_ACADEMY', squareClubPlanEnv: 'SQUARE_PLAN_COACH_ACADEMY_CLUB' },
  { role: 'parent', key: 'pass', label: 'Parent Pass', pence: 299, squarePlanEnv: 'SQUARE_PLAN_PARENT_PASS', squareClubPlanEnv: 'SQUARE_PLAN_PARENT_PASS_CLUB' },
];

export const findPlan = (role: string, key: string): PlanDef | undefined => PLANS.find((p) => p.role === role && p.key === key);

/** Marketing slugs used in /auth/sign-up?plan=<slug>. Player plans keep their plain name; others are prefixed. */
export function parsePlanSlug(slug: string | null | undefined): PlanDef | undefined {
  if (!slug) return undefined;
  const s = slug.toLowerCase();
  const direct = PLANS.find((p) => p.role === 'player' && p.key === s);
  if (direct) return direct;
  const [role, key] = s.split('-', 2) as [string, string];
  return findPlan(role, key);
}
export const planSlug = (p: PlanDef): string => (p.role === 'player' ? p.key : `${p.role}-${p.key}`);
