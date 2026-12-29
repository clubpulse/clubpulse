// Server-only. Renders one role's page for the signed-in person.

import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { fetchProfile } from '@/lib/profile/service';
import { getAudience } from '@/lib/nav/audience';
import { asAdmin } from '@/lib/nav/menu';
import { ROLE_PAGES, holdsRole, rolePagesFor, roleTools, type PageRole } from '@/lib/nav/role-pages';
import { getAdminClubIds } from '@/lib/mobile/club-data';
import { getRoleData } from '@/lib/roles/data';
import { RoleNotHeld } from '@/components/roles/RolePageView';
import { RolePageViewV8 } from '@/components/roles/RolePageViewV8';

export async function renderRolePage(role: PageRole) {
  const user = await requireUser();
  // A club admin is recognised the same way the menu recognises one
  const [base, adminClubs] = await Promise.all([getAudience(user.id), getAdminClubIds(user.id)]);
  const audience = adminClubs.length > 0 ? asAdmin(base) : base;
  const page = ROLE_PAGES[role];
  if (!holdsRole(audience, role)) return <RoleNotHeld page={page} />;

  const supabase = await createClient();
  const [profile, data] = await Promise.all([fetchProfile(supabase, user.id), getRoleData(role, user.id)]);
  const name = profile.success
    ? (profile.data.display_name || profile.data.full_name || 'You').split(' ')[0]
    : user.email?.split('@')[0] ?? 'You';

  return <RolePageViewV8 page={page} pages={rolePagesFor(audience)} name={name} data={data} tools={roleTools(role, audience)} />;
}
