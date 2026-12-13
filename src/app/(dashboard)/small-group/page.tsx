import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { SmallGroupBoard } from '@/components/coach/SmallGroupBoard';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Small-group sessions' };

export default async function SmallGroupPage() {
  const user = await requireUser();
  const admin = createAdminClient();
  const [{ data: coach }, lock] = await Promise.all([
    admin.from('coach_profiles').select('id').eq('user_id', user.id).limit(1),
    accountLockFor(admin, user.id),
  ]);
  // A junior never pays. A parent books for them.
  const canBook = !lock.junior;
  return (
    <div style={{ padding: '8px 0 40px' }}>
      <h1 style={{ fontFamily: 'var(--font-syne)', fontWeight: 800, fontSize: 'clamp(30px,4vw,44px)', margin: '0 0 8px' }}>Small-group sessions</h1>
      <p style={{ margin: '0 0 24px', color: 'rgba(255,255,255,.8)', maxWidth: '60ch' }}>Fixed-price sessions listed by SHIFTUP and run by DBS-verified coaches.</p>
      <SmallGroupBoard isCoach={!!coach?.length} canBook={canBook} />
    </div>
  );
}
