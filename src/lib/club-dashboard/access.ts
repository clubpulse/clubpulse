// Who may open which view. Pure.
//
// In production a person gets only the views their club role allows, from the roles the app already has:
// a club admin gets the admin view and a club coach gets the age-group coach view. There is no stored head coach or
// welfare officer role yet, so those two views open only in previews (see the migration draft for where they will live).
// In a preview build any signed-in person may open any view, to demo them; the example data is not anyone's.

import { DASHBOARD_ROLES, type DashboardRole } from './types';

export function allowedRoles(input: { preview: boolean; memberRoles: string[] }): DashboardRole[] {
  if (input.preview) return [...DASHBOARD_ROLES];
  const out: DashboardRole[] = [];
  if (input.memberRoles.includes('club_admin')) out.push('admin');
  if (input.memberRoles.includes('coach')) out.push('age_group_coach');
  return out;
}

/** The view asked for if it is allowed, else the first allowed one. A view that is not allowed is never named back. */
export function pickRole(asked: string | undefined, allowed: DashboardRole[]): DashboardRole | null {
  return allowed.find((r) => r === asked) ?? allowed[0] ?? null;
}

export const ROLE_LABEL: Record<DashboardRole, string> = {
  head_coach: 'Head coach',
  age_group_coach: 'Age-group coach',
  admin: 'Admin / chair',
  welfare_officer: 'Welfare officer',
};
