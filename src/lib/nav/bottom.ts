// The phone tab bar on the website. It follows the role Home is showing, the same five jobs as the app.
// Defined once in hubs.ts. A junior never sees the senior Community. Wellness is shown and gated on the server (src/lib/wellness/eligibility.ts).

import { barFor } from './hubs';
import type { Audience } from './menu';
import type { PageRole } from './role-pages';

export type BottomLink = { href: string; label: string; icon: string; color?: string };

export function viewedRoleFor(audience: Audience, viewed?: PageRole | null): PageRole {
  return !viewed || viewed === 'volunteer' ? infer(audience) : viewed;
}

function infer(audience: Audience): PageRole {
  if (audience.junior || audience.roles.includes('player')) return 'player';
  if (audience.roles.includes('coach')) return 'coach';
  if (audience.roles.includes('parent')) return 'parent';
  if (audience.admin) return 'admin';
  return 'player';
}

export function bottomLinksFor(audience: Audience, viewed?: PageRole | null): BottomLink[] {
  const role = !viewed || viewed === 'volunteer' ? infer(audience) : viewed;
  return barFor(role === 'volunteer' ? 'player' : role, { junior: audience.junior });
}
