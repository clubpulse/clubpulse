import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getAudience } from '@/lib/nav/audience';
import { pillarByKey, pillarSections } from '@/lib/nav/pillars';
import { PillarPageView } from '@/components/pillars/PillarPageView';
import { WellnessToday } from '@/components/wellness/WellnessToday';
import { getWellnessToday, getReadinessTrend } from '@/lib/actions/wellness';
import { TrendChart } from '@/components/wellness/TrendChart';
import { ukToday } from '@/lib/utils/uk-date';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Wellness' };

export default async function WellnessPage() {
  const user = await requireUser();
  const pillar = pillarByKey('wellness');
  if (!pillar) notFound();
  const audience = await getAudience(user.id);
  const sections = pillarSections('wellness', audience);

  // Today's tools lead the page, for players. Everyone else keeps the plain pillar page.
  let lead = null;
  if (audience.roles.includes('player')) {
    const [today, trend] = await Promise.all([getWellnessToday(), getReadinessTrend()]);
    lead = today.success
      ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <WellnessToday initial={today.data} />
          {trend.success && <TrendChart days={trend.data.days} rows={trend.data.rows} today={ukToday()} />}
          <aside className="app-card app-cream" style={{ maxWidth: 980 }}>
            <span className="app-eyebrow">NEED TO TALK TO SOMEONE?</span>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Samaritans are free on 116 123, any time. Your coach or club welfare officer can also help.</p>
            <Link href="/wellness/support" className="app-arrow-link" style={{ color: '#0A1024' }}>See support options</Link>
          </aside>
        </div>
      )
      : <p role="alert" style={{ padding: 16, borderRadius: 12, border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.75)' }}>{today.error}</p>;
  }
  return <PillarPageView calm pillar={pillar} sections={sections} lead={lead} />;
}
