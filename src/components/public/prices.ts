import { PLANS, type PlanDef, type PlanRole } from '@/lib/payments/plans';

/** Prices are read from the checkout plan table. They are never typed into page copy. */
export const gbp = (pence: number): string => `£${(pence / 100).toFixed(2)}`;
export const plansFor = (role: PlanRole): PlanDef[] => PLANS.filter((p) => p.role === role);
export const priceOf = (role: PlanRole, key: string): string => {
  const p = PLANS.find((x) => x.role === role && x.key === key);
  if (!p) throw new Error(`Unknown plan ${role}/${key}`);
  return gbp(p.pence);
};
/** Planned club plan price. Club plans are not yet on sale; see PRICING_SPECIFICATION.md. */
export const CLUB_PLAN_FROM = '£29.99';
