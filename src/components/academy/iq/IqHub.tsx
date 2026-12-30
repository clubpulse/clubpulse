'use client';

// The Cricket IQ hub: pillar filter pills (instant, in the browser), a progress counter, a "From your coach" strip and one
// card per bite.

import Link from 'next/link';
import { useState } from 'react';
import { IQ_BITES, IQ_PILLARS, PILLAR_LABEL, biteById, bitesIn, readLabel, type IqPillar } from '@/lib/academy/cricket-iq';
import { Glyph } from '@/components/icons/Glyph';
import { DoneMark, PillarBadge, iqCard } from '@/components/academy/iq/ui';

type Assigned = { id: string; biteId: string; note: string | null; coachName: string };

export function IqHub({ completed, assignments }: { completed: string[]; assignments: Assigned[] }) {
  const [filter, setFilter] = useState<IqPillar | 'all'>('all');
  const done = new Set(completed);
  const shown = bitesIn(filter);
  const count = IQ_BITES.filter((b) => done.has(b.id)).length;
  const pills: Array<{ key: IqPillar | 'all'; label: string }> = [{ key: 'all', label: 'All' }, ...IQ_PILLARS.map((p) => ({ key: p, label: PILLAR_LABEL[p] }))];
  const fromCoach = assignments.filter((a) => biteById(a.biteId));

  return (
    <div data-iq-hub style={{ display: 'grid', gap: 14 }}>
      <p data-iq-progress style={{ margin: 0, fontSize: 15, color: '#3d4440' }}>
        <strong style={{ color: '#101211' }}>{count} of {IQ_BITES.length}</strong> done
      </p>

      {fromCoach.length > 0 && (
        <section aria-label="From your coach" data-iq-from-coach style={{ display: 'grid', gap: 8 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#0B5E57' }}>From your coach</p>
          {fromCoach.map((a) => {
            const bite = biteById(a.biteId)!;
            return (
              <Link key={a.id} href={`/academy/iq/${bite.id}`} style={{ ...iqCard, borderColor: '#2DD4BF', textDecoration: 'none', color: '#101211', display: 'grid', gap: 4 }}>
                <strong style={{ fontSize: 16 }}>{bite.title}</strong>
                <span style={{ fontSize: 14, color: '#3d4440' }}>{a.coachName}{a.note ? `: ${a.note}` : ''}</span>
              </Link>
            );
          })}
        </section>
      )}

      <div role="tablist" aria-label="Cricket IQ pillars" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
        {pills.map((p) => {
          const on = filter === p.key;
          return (
            <button key={p.key} type="button" role="tab" aria-selected={on} onClick={() => setFilter(p.key)} data-iq-filter={p.key}
              style={{ flexShrink: 0, minHeight: 44, padding: '0 16px', borderRadius: 4, border: on ? 0 : '1px solid rgba(16,18,17,0.18)', background: on ? '#C6FF1A' : 'transparent', color: on ? '#0A1024' : '#101211', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {p.label}
            </button>
          );
        })}
      </div>

      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
        {shown.map((b) => (
          <li key={b.id}>
            <Link href={`/academy/iq/${b.id}`} data-iq-bite={b.id} style={{ ...iqCard, display: 'grid', gap: 8, textDecoration: 'none', color: '#101211' }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <PillarBadge pillar={b.pillar} />
                <DoneMark done={done.has(b.id)} />
              </span>
              <strong style={{ fontSize: 17 }}>{b.title}</strong>
              <span style={{ fontSize: 14, lineHeight: 1.45, color: '#3d4440' }}>{b.rule}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#3d4440' }}>
                <Glyph e="stopwatch" size={14} motion="none" colour="#94A3B8" />{readLabel(b)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
