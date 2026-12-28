import type { Metadata } from 'next';
import { restrictedFeatureScreen } from '@/components/safeguarding/RestrictedFeature';
import { requireUser } from '@/lib/auth/server';
import { getReadinessTrend, getWellnessToday } from '@/lib/actions/wellness';
import { TrendChart } from '@/components/wellness/TrendChart';
import { CheckIn } from '@/components/wellness/v1/CheckIn';
import { StepsStrip } from '@/components/wellness/v1/StepsStrip';
import { SupportCard, WellnessFrame } from '@/components/wellness/v1/WellnessFrame';
import { ukToday } from '@/lib/utils/uk-date';

export const metadata: Metadata = { title: 'Wellness' };

export default async function WellnessOverview() {
  const user = await requireUser();
  { const restricted = await restrictedFeatureScreen(user.id, 'Wellness'); if (restricted) return restricted; }
  const [today, trend] = await Promise.all([getWellnessToday(), getReadinessTrend()]);
  const r = today.success ? today.data.readiness : null;
  return (
    <WellnessFrame current="overview">
      <StepsStrip />
      <div className="wellness-overview">
        {today.success
          ? <CheckIn initial={r ? { sleep: r.sleep, mood: r.mood, soreness: r.soreness, stress: r.stress } : null} />
          : <p role="alert">{today.error}</p>}
        {trend.success && <TrendChart days={trend.data.days} rows={trend.data.rows} today={ukToday()} />}
      </div>
      <SupportCard />
    </WellnessFrame>
  );
}
