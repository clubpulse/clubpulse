import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { getReadinessTrend, getWellnessToday } from '@/lib/actions/wellness';
import { TrendChart } from '@/components/wellness/TrendChart';
import { CheckIn } from '@/components/wellness/v1/CheckIn';
import { StepsStrip } from '@/components/wellness/v1/StepsStrip';
import { SupportCard, WellnessFrame } from '@/components/wellness/v1/WellnessFrame';
import { wellnessAccessFor } from '@/lib/wellness/eligibility-server';
import { WellnessNotice } from '@/components/wellness/v1/WellnessNotice';
import { ukToday } from '@/lib/utils/uk-date';
import { WellnessReportCard } from '@/components/wellness/WellnessReportCard';
import { accountLockFor } from '@/lib/account/lock';
import { createAdminClient } from '@/lib/supabase/admin';
import { lastDays } from '@/lib/wellness/trend';

export const metadata: Metadata = { title: 'Wellness' };

export default async function WellnessOverview() {
  const user = await requireUser();
  const [page, checkin, steps] = await Promise.all([
    wellnessAccessFor(user.id, 'overview'),
    wellnessAccessFor(user.id, 'checkin'),
    wellnessAccessFor(user.id, 'health_integrations'),
  ]);
  if (!page.allowed) return <WellnessFrame current="overview"><WellnessNotice decision={page} /></WellnessFrame>;
  // Only ask for the check-in data when this person may use it (the actions refuse as well).
  const [today, trend] = checkin.allowed ? await Promise.all([getWellnessToday(), getReadinessTrend()]) : [null, null];
  const r = today?.success ? today.data.readiness : null;
  const lock = await accountLockFor(createAdminClient(), user.id);
  const from = lastDays(ukToday(), 28)[0];
  const admin = createAdminClient();
  const [{ count: checkCount }, { count: recoveryCount }] = await Promise.all([
    admin.from('wellness_readiness').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('check_date', from),
    admin.from('wellness_recovery').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('log_date', from),
  ]);
  const hasData = (checkCount ?? 0) > 0 || (recoveryCount ?? 0) > 0;
  return (
    <WellnessFrame current="overview">
      {steps.allowed && <StepsStrip />}
      <div className="wellness-overview">
        {!checkin.allowed
          ? <WellnessNotice decision={checkin} />
          : today?.success
            ? <CheckIn junior={lock.junior} initial={r ? { sleep: r.sleep, mood: r.mood, soreness: r.soreness, stress: r.stress } : null} />
            : <p role="alert">{today?.error}</p>}
        {trend?.success && <TrendChart junior={lock.junior} days={trend.data.days} rows={trend.data.rows} today={ukToday()} />}
        <WellnessReportCard junior={lock.junior} hasData={hasData} />
      </div>
      <SupportCard />
    </WellnessFrame>
  );
}
