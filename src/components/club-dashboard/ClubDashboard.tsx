// The page body: header, the EXAMPLE DATA badge, the preview-only role switcher, and the one view the person may see.

import type { DashboardRole, DashboardView } from '@/lib/club-dashboard/types';
import { ROLE_LABEL } from '@/lib/club-dashboard/access';
import { RoleSwitcher } from './RoleSwitcher';
import { AdminView } from './views/AdminView';
import { AgeGroupCoachView } from './views/AgeGroupCoachView';
import { HeadCoachView } from './views/HeadCoachView';
import { WelfareView } from './views/WelfareView';

const BLURB: Record<DashboardRole, string> = {
  head_coach: 'How the club is progressing across the pillars, and which age groups need attention.',
  age_group_coach: 'Your squad: who to work with this week, drills and workload.',
  admin: 'How the club is using SHIFTUP, plan and billing, and who belongs. Counts only: no individual player data.',
  welfare_officer: 'Wellness and injury flags, consent and age verification, and the alert log. No technique or performance data.',
};

export function ClubDashboard({ view, allowed, showSwitcher }: { view: DashboardView; allowed: DashboardRole[]; showSwitcher: boolean }) {
  const role = view.role;
  return (
    <div className="p8-club mx-auto flex w-full max-w-6xl flex-col gap-4 text-foreground" data-role={role}>
      <header className="p8-club-head rounded-3xl border border-white/10 bg-gradient-to-br from-brand-primary-dark via-surface-1 to-background p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-brand-sky">{view.clubName}</p>
            <h1 className="m-0 mt-1 text-3xl font-extrabold leading-tight text-white sm:text-4xl">Club dashboard</h1>
            <p className="m-0 mt-1 text-lg font-semibold text-brand-gold">{ROLE_LABEL[role]}</p>
          </div>
          <span role="status" className="rounded-full border border-brand-gold bg-brand-gold/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em] text-brand-gold">Example data</span>
        </div>
        <p className="m-0 mt-3 max-w-2xl text-sm leading-relaxed text-white/70">{BLURB[role]}</p>
        <p className="m-0 mt-2 text-xs text-white/70">All names and numbers on this page are made up. As of {view.asOf}.</p>
      </header>
      {showSwitcher && allowed.length > 1 ? <RoleSwitcher current={role} /> : null}
      {view.role === 'head_coach' ? <HeadCoachView view={view} /> : null}
      {view.role === 'age_group_coach' ? <AgeGroupCoachView view={view} /> : null}
      {view.role === 'admin' ? <AdminView view={view} /> : null}
      {view.role === 'welfare_officer' ? <WelfareView view={view} /> : null}
    </div>
  );
}
