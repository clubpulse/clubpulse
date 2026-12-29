import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { isUnder13 } from '@/lib/academy-v1/rules';
import { W } from '@/lib/wellness/v1';
import { wellnessAccessFor } from '@/lib/wellness/eligibility-server';
import { WellnessNotice } from '@/components/wellness/v1/WellnessNotice';
import { WellnessFrame, card } from '@/components/wellness/v1/WellnessFrame';

export const metadata: Metadata = { title: 'Support | Wellness' };

const tel = (how: string): string | null => { const m = /^Call ([\d ]+)$/.exec(how); return m ? `tel:${m[1].replace(/\s/g, '')}` : null; };

export default async function SupportPage() {
  const user = await requireUser();
  const access = await wellnessAccessFor(user.id, 'support');
  if (!access.allowed) return <WellnessFrame current="support"><WellnessNotice decision={access} /></WellnessFrame>;
  const { age } = await getAgeInfo(user.id);
  const s = W.support;
  const rows = isUnder13(age) ? [...s.rows].sort((a, b) => Number(/Childline|welfare/i.test(b.who)) - Number(/Childline|welfare/i.test(a.who))) : s.rows;
  return (
    <WellnessFrame current="support">
      <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)' }}>{s.intro}</p>
      {rows.map((r) => {
        const href = tel(r.how);
        return (
          <section key={r.who} style={{ ...card, display: 'grid', gap: 4 }} data-wellness-row={r.who}>
            <h2 style={{ margin: 0, fontSize: 17 }}>{r.who}</h2>
            {href ? <a href={href} style={{ color: '#C6FF1A', fontWeight: 700, fontSize: 16 }}>{r.how}</a> : <p style={{ margin: 0, color: '#C6FF1A', fontWeight: 700 }}>{r.how}</p>}
            <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>{r.note}</p>
          </section>
        );
      })}
      <p style={{ margin: 0, fontWeight: 700 }}>{s.danger}</p>
    </WellnessFrame>
  );
}
