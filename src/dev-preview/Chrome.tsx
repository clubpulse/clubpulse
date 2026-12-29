import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { BottomNav } from '@/components/layout/BottomNav';
import { rolePagesFor, homeRole } from '@/lib/nav/role-pages';
import { menuFor } from '@/lib/nav/menu';
import { AUDIENCES, SYNTHETIC_USER } from './fixtures';

// The real navigation components, arranged as DashboardShell arranges them, with a synthetic audience in place of the lookup.
export function PreviewChrome({ who, children }: { who: string; children: ReactNode }) {
  const { audience } = AUDIENCES[who] ?? AUDIENCES['adult-player'];
  const home = homeRole(audience, undefined, undefined);
  const role = audience.junior || audience.roles.includes('player') ? 'player' : audience.roles.includes('coach') ? 'coach' : audience.roles.includes('parent') ? 'parent' : audience.admin ? 'admin' : 'player';
  return (
    <div className="app-v6 min-h-screen text-white" style={{ background: 'var(--background)' }}>
      <div className="flex min-h-screen">
        <Sidebar audience={audience} isPlatformAdmin={false} viewed={home?.role ?? null} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar name={SYNTHETIC_USER.name} balance={120} showAdmin={audience.admin} pages={rolePagesFor(audience)} roleTitle={home?.title} allPages={menuFor(audience, { showSchool: false, community: false } as never)} />
          <main className="min-w-0 flex-1">
            <div className="app-content pb-24 md:pb-10">
              <Suspense fallback={null}><SectionTabs role={role} junior={audience.junior} viewed={home?.role ?? null} /></Suspense>
              {children}
            </div>
          </main>
        </div>
      </div>
      <BottomNav audience={audience} isPlatformAdmin={false} viewed={home?.role ?? null} />
    </div>
  );
}
