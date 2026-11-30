// Previews and development only (the page decides). Plain links, so it works without script.

import Link from 'next/link';
import { DASHBOARD_ROLES, type DashboardRole } from '@/lib/club-dashboard/types';
import { ROLE_LABEL } from '@/lib/club-dashboard/access';

export function RoleSwitcher({ current }: { current: DashboardRole }) {
  return (
    <nav aria-label="Preview role switcher" className="rounded-2xl border border-dashed border-brand-gold/40 bg-brand-gold/5 p-2.5">
      <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.1em] text-brand-gold">Preview only: switch role</p>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {DASHBOARD_ROLES.map((r) => (
          <li key={r}>
            <Link href={`/club/dashboard?role=${r}`} aria-current={r === current ? 'page' : undefined}
              className={`inline-block rounded-full border px-3 py-1.5 text-sm font-semibold ${r === current ? 'border-brand-sky bg-brand-sky/20 text-white' : 'border-white/15 text-white/70 hover:border-white/40'}`}>
              {ROLE_LABEL[r]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
