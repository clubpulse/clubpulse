import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { PayoutsPricing } from '@/components/coach/PayoutsPricing';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Payouts & Pricing' };

export default async function CoachPayoutsPage() {
  const user = await requireUser();
  const { data } = await createAdminClient().from('coach_profiles').select('id').eq('user_id', user.id).limit(1);
  if (!data?.length) redirect('/coach');
  return (
    <div style={{ padding: '8px 0 40px' }}>
      <h1 style={{ fontFamily: 'var(--font-syne)', fontWeight: 800, fontSize: 'clamp(30px,4vw,44px)', margin: '0 0 8px' }}>Payouts &amp; Pricing</h1>
      <p style={{ margin: '0 0 24px', color: 'rgba(255,255,255,.8)', maxWidth: '60ch' }}>Set your two price sheets, choose who pays the 5% SHIFTUP Marketplace Fee on each, add your UK bank account and watch your earnings move from Pending to Available to Paid.</p>
      <PayoutsPricing />
    </div>
  );
}
