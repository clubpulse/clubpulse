'use client';

// Profiles: the Bowler and Batter tabs. Bowler: stat grid, where your balls pitched, best spells. Batter: stat grid, the 3D wagon wheel, best innings.
// Then head to head. All from `data`.
import { useEffect, useState } from 'react';
import type { NetLabProfileData } from '@/lib/net-lab/contest/profile-types';
import { Ground3D } from './Ground3D';
import { card, eyebrow } from './NetLabShell';
import { PitchMap } from './PitchMap';

function HandPicker() {
  const [hand, setHand] = useState<'RHB' | 'LHB'>('RHB');
  useEffect(() => { fetch('/api/net-lab/contest/hand').then((r) => (r.ok ? r.json() : null)).then((d) => d?.hand && setHand(d.hand)).catch(() => {}); }, []);
  const pick = (h: 'RHB' | 'LHB') => { setHand(h); fetch('/api/net-lab/contest/hand', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hand: h }) }).catch(() => {}); };
  return (
    <section className={card}>
      <p className={eyebrow}>Batting hand</p>
      <div role="radiogroup" aria-label="Batting hand" className="mt-2 grid grid-cols-2 gap-2">
        {([['RHB', 'Right handed'], ['LHB', 'Left handed']] as const).map(([h, t]) => (
          <button key={h} type="button" role="radio" aria-checked={hand === h} onClick={() => pick(h)}
            className={`min-h-[44px] rounded-full text-sm font-bold ${hand === h ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white'}`}>{t}</button>
        ))}
      </div>
    </section>
  );
}

export function ProfileScreen({ data }: { data: NetLabProfileData | null }) {
  const [tab, setTab] = useState<'bowler' | 'batter'>('bowler');
  const side = data ? data[tab] : null;
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Profile" className="grid grid-cols-2 gap-2 rounded-full bg-[#121A36] p-1 lg:max-w-sm">
        {(['bowler', 'batter'] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`min-h-[44px] rounded-full text-sm font-bold capitalize ${tab === t ? 'bg-[#C6FF1A] text-[#0A1024]' : 'text-white'}`}>{t}</button>
        ))}
      </div>
      {!side ? <p className={`${card} text-sm text-[#8A93B2]`}>Play a contest and your profile fills in.</p> : (
        <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          <div className="space-y-4">
            <dl className={`${card} grid grid-cols-2 gap-3`}>{side.stats.map((s) => <div key={s.label}><dt className={eyebrow}>{s.label}</dt><dd className="text-2xl font-extrabold">{s.value}</dd></div>)}</dl>
            <section className={card}>
              <p className={eyebrow}>{tab === 'bowler' ? 'Pitch map' : 'Wagon wheel'}</p>
              <div className="mt-2">
                {tab === 'bowler' && data ? <PitchMap balls={data.bowler.pitched} size="large" label="Where your balls pitched" />
                  : data ? <Ground3D label="Wagon wheel" shots={data.batter.shots} height={300} /> : null}
              </div>
            </section>
          </div>
          <div className="space-y-4">
            {tab === 'batter' && <HandPicker />}
            <section className={card}>
              <p className={eyebrow}>{tab === 'bowler' ? 'Best spells' : 'Best innings'}</p>
              {side.best.length ? <ul className="mt-2 divide-y divide-white/10">{side.best.map((b) => <li key={b.title} className="py-3"><b>{b.title}</b><br /><span className="text-sm text-[#8A93B2]">{b.detail}</span></li>)}</ul> : <p className="mt-2 text-sm text-[#8A93B2]">None yet.</p>}
            </section>
            <section className={card}>
              <p className={eyebrow}>Head to head</p>
              {data?.headToHead.length ? <ul className="mt-2 divide-y divide-white/10">{data.headToHead.map((h) => <li key={h.opponent} className="flex justify-between py-3"><b>{h.opponent}</b><span className="text-[#F0E2BE]">{h.record}</span></li>)}</ul> : <p className="mt-2 text-sm text-[#8A93B2]">None yet.</p>}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
