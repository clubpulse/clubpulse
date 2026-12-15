'use client';

// Net Lab home: your bowling and batting numbers, the head to head list, recent sessions, and the one big button.
// All the numbers come in as `data`. With none yet, each block says so.
import type { NetLabProfileData } from '@/lib/net-lab/contest/profile-types';
import { BallIcon, BatIcon } from './Icons';
import { card, eyebrow, primary } from './NetLabShell';

function StatCard({ title, icon, stats }: { title: string; icon: React.ReactNode; stats: Array<{ label: string; value: string }> | undefined }) {
  return (
    <section className={card} aria-label={title}>
      <p className={`${eyebrow} flex items-center gap-2 text-[#C6FF1A]`}>{icon}{title}</p>
      {stats && stats.length ? (
        <dl className="mt-3 grid grid-cols-2 gap-3">{stats.slice(0, 4).map((s) => <div key={s.label}><dt className={eyebrow}>{s.label}</dt><dd className="text-xl font-extrabold">{s.value}</dd></div>)}</dl>
      ) : <p className="mt-3 text-sm text-[#8A93B2]">No contests yet. Play one and your numbers appear here.</p>}
    </section>
  );
}

export function HomeScreen({ data, onStart }: { data: NetLabProfileData | null; onStart: () => void }) {
  return (
    <div className="space-y-4 lg:grid lg:grid-cols-[1fr_1fr] lg:gap-4 lg:space-y-0">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <StatCard title="Bowler" icon={<BallIcon size={18} />} stats={data?.bowler.stats} />
          <StatCard title="Batter" icon={<BatIcon size={18} />} stats={data?.batter.stats} />
        </div>
        <section className={card} aria-label="Head to head">
          <p className={eyebrow}>Head to head</p>
          {data?.headToHead.length ? (
            <ul className="mt-2 divide-y divide-white/10">{data.headToHead.map((h) => <li key={h.opponent} className="flex items-center justify-between py-3"><span className="font-semibold">{h.opponent}</span><span className="text-[#F0E2BE]">{h.record}</span></li>)}</ul>
          ) : <p className="mt-2 text-sm text-[#8A93B2]">Nobody yet. Your first contest starts the list.</p>}
        </section>
      </div>
      <div className="space-y-4">
        <section className={card} aria-label="Recent sessions">
          <p className={eyebrow}>Recent sessions</p>
          {data?.recent.length ? (
            <ul className="mt-2 divide-y divide-white/10">{data.recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <span><b>{r.opponent}</b><br /><span className="text-sm text-[#8A93B2]">{r.detail}</span></span>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${r.won ? 'bg-[#C6FF1A]/15 text-[#C6FF1A]' : 'bg-[#D0112B]/20 text-[#F8509A]'}`}>{r.won ? 'Won' : 'Lost'}</span>
              </li>))}</ul>
          ) : <p className="mt-2 text-sm text-[#8A93B2]">No sessions yet.</p>}
        </section>
        <button type="button" onClick={onStart} className={primary}>Start a contest</button>
      </div>
    </div>
  );
}
