import type { ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { APP_VIEW_COOKIE } from '@/lib/auth/app-view';
import { getAdminContext, getAdminSession } from '@/lib/auth/admin';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { fetchProfile, fetchWallet } from '@/lib/profile/service';
import { totalBalance } from '@/lib/types/scores';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { BottomNav } from '@/components/layout/BottomNav';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { NavTiming } from '@/components/layout/NavTiming';
import { Suspense } from 'react';
import { getAudience } from '@/lib/nav/audience';
import { asAdmin, asStaff, menuFor } from '@/lib/nav/menu';
import { communityOpen } from '@/lib/community/service';
import { ROLE_COOKIE, homeRole, rolePagesFor } from '@/lib/nav/role-pages';
import { accountLockFor, underEighteenLockEnabled } from '@/lib/account/lock';
import { guardianPromptFor } from '@/lib/community/guardian-consent';
import { LockedAccount } from '@/components/layout/LockedAccount';
import './app-v6.css';
import '@/components/v8/v8.css';
import '@/components/v8/v8-ivory.css';

// Signed-in app chrome, shared by the (dashboard) layout and public routes that also serve signed-in users.
export async function DashboardShell({ user, children }: { user: User; children: ReactNode }) {
  // Worked out before the phone-app branch. The cp_app cookie only hides the website navigation.
  // Anyone can set it in a browser, so it must not skip the under-18 lock.
  const lockPromise = underEighteenLockEnabled() ? accountLockFor(createAdminClient(), user.id) : Promise.resolve(null);
  const [lock, jar] = await Promise.all([lockPromise, cookies()]);
  let guardianEmail = '';
  if (lock?.reason === 'needs_parent') {
    const meta = (user.user_metadata as { guardian_email?: unknown } | null)?.guardian_email;
    const fallback = typeof meta === 'string' ? meta : '';
    try {
      guardianEmail = (await guardianPromptFor(user.id, fallback)).email;
    } catch (e) {
      console.error('[auth] guardian prompt:', e instanceof Error ? e.message : e);
      guardianEmail = fallback;
    }
  }
  const body = lock?.locked ? <LockedAccount state={lock} guardianEmail={guardianEmail} /> : children;

  // Inside the phone app the page is shown in a web view under the app's own header and tabs,
  // so the website's navigation is left out.
  if (jar.get(APP_VIEW_COOKIE)?.value === '1') {
    return (
      <div className="app-v6 min-h-screen" data-app-view="1" style={{ background: '#F5F4EF', color: '#101211' }}>
        <main className="mx-auto max-w-3xl px-4 py-5 pb-10">{body}</main>
      </div>
    );
  }

  const supabase = await createClient();

  const [profile, wallet, adminCtx, platformAdmin, membershipRow, baseAudience] = await Promise.all([
    fetchProfile(supabase, user.id),
    fetchWallet(supabase, user.id),
    getAdminContext(user.id),
    getAdminSession(),
    supabase
      .from('club_members')
      .select('club_id')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle(),
    getAudience(user.id),
  ]);
  const isPlatformAdmin = platformAdmin?.id === user.id;

  // Show School nav link only when the user's club has an active school programme
  let showSchool = false;
  if (membershipRow.data?.club_id) {
    const { data: sp } = await supabase
      .from('school_programs')
      .select('id')
      .eq('club_id', membershipRow.data.club_id)
      .eq('is_active', true)
      .maybeSingle();
    showSchool = !!sp;
  }

  const name = profile.success
    ? profile.data.display_name || profile.data.full_name
    : user.email?.split('@')[0] ?? 'Player';
  const balance = totalBalance(wallet.success ? wallet.data : null);
  // SHIFTUP staff see both sides. A club admin sees the club tools, and the player side only if
  // they also hold the Player role.
  const audience = isPlatformAdmin ? asStaff(baseAudience) : adminCtx.adminClubIds.length > 0 ? asAdmin(baseAudience) : baseAudience;

  // An under-18 account waits for a parent (UNDER_18_LOCK_ENABLED). The parent's own pages are for adults and are unaffected.
  const home = homeRole(audience, undefined, jar.get(ROLE_COOKIE)?.value);
  const roleTitle = home?.title;

  return (
    <div className="app-v6 min-h-screen" style={{ background: '#F5F4EF', color: '#101211' }}>
      <div className="flex min-h-screen">
        <Sidebar audience={audience} isPlatformAdmin={isPlatformAdmin} viewed={home?.role ?? null} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar name={name} balance={balance} showAdmin={adminCtx.adminClubIds.length > 0} pages={rolePagesFor(audience)} roleTitle={roleTitle} allPages={menuFor(audience, { showSchool, community: communityOpen() }).map((g) => ({ label: g.label, links: g.links.map((l) => ({ href: l.href, label: l.label })) }))} />
          <main className="min-w-0 flex-1">
            <div className="app-content pb-24 md:pb-10">
              {lock?.locked ? null : <Suspense fallback={null}><SectionTabs role={sectionRole(audience)} junior={audience.junior} viewed={home?.role ?? null} /></Suspense>}
              {body}
            </div>
          </main>
        </div>
      </div>
      <NavTiming />
      <BottomNav audience={audience} isPlatformAdmin={isPlatformAdmin} viewed={home?.role ?? null} />
    </div>
  );
}

function sectionRole(a: { roles: string[]; junior: boolean; admin: boolean }): 'player' | 'coach' | 'parent' | 'admin' {
  if (a.junior || a.roles.includes('player')) return 'player';
  if (a.roles.includes('coach')) return 'coach';
  if (a.roles.includes('parent')) return 'parent';
  if (a.admin) return 'admin';
  return 'player';
}
