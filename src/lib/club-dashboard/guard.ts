// Defence in depth. The loaders build each view field by field, so a forbidden field should never get in. This walks the finished
// view anyway and throws if one has: a mistake in a loader then fails loudly instead of showing someone data they may not see.

import type { DashboardRole, DashboardView } from './types';

type Rule = { forbiddenKeys: string[]; noPlayerRows: boolean };

const rule = (forbiddenKeys: string[], noPlayerRows = false): Rule => ({ forbiddenKeys: forbiddenKeys.map((k) => k.toLowerCase()), noPlayerRows });

export const RULES: Record<DashboardRole, Rule> = {
  // Club-wide figures and coach activity. No individual player and nothing about welfare or consent.
  head_coach: rule(['players', 'player', 'playerLabel', 'focus', 'workWith', 'availability', 'load', 'confidence', 'welfare', 'injury', 'flags', 'consent', 'alertLog', 'ageVerification', 'plan', 'membership', 'activeUsers'], true),
  // One squad. No welfare or consent detail, and nothing about the club's accounts.
  age_group_coach: rule(['welfare', 'injury', 'flags', 'consent', 'guardianConsent', 'filmingConsent', 'ageVerification', 'alertLog', 'outstanding', 'plan', 'membership', 'activeUsers', 'usage', 'trend', 'coachActivity']),
  // Aggregates only. No row for any person, and nothing about technique or welfare.
  admin: rule(['players', 'player', 'playerLabel', 'label', 'score', 'scores', 'overall', 'confidence', 'focus', 'workWith', 'drills', 'drillsSet', 'drillsDone', 'availability', 'load', 'welfare', 'injury', 'flags', 'consent', 'guardianConsent', 'filmingConsent', 'ageVerification', 'alertLog', 'outstanding', 'trend', 'coachActivity', 'ageGroups'], true),
  // Welfare, consent and the alert log. No technique or performance data.
  welfare_officer: rule(['score', 'scores', 'overall', 'squadAverage', 'pillars', 'trend', 'confidence', 'focus', 'workWith', 'drills', 'drillsSet', 'drillsDone', 'load', 'sessionsThisWeek', 'technique', 'analysis', 'coachActivity', 'ageGroups', 'usage', 'plan', 'membership', 'activeUsers']),
};

const PLAYER_LABEL = /\bPlayer [A-Z]\b/;

function walk(value: unknown, path: string, r: Rule, role: DashboardRole): void {
  if (typeof value === 'string') {
    if (r.noPlayerRows && PLAYER_LABEL.test(value)) throw new Error(`club-dashboard: a player label reached the ${role} view at ${path}`);
    return;
  }
  if (Array.isArray(value)) { value.forEach((v, i) => walk(v, `${path}[${i}]`, r, role)); return; }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (r.forbiddenKeys.includes(k.toLowerCase())) throw new Error(`club-dashboard: field "${k}" is not allowed in the ${role} view (at ${path})`);
      walk(v, `${path}.${k}`, r, role);
    }
  }
}

export function assertAllowed<T extends DashboardView>(role: DashboardRole, view: T): T {
  walk(view, role, RULES[role], role);
  return view;
}
