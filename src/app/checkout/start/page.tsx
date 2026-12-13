import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/server';
import { startCheckout } from '@/lib/payments/checkout';
import { parsePlanSlug, planSlug } from '@/lib/payments/plans';
import MarketingNav from '@/components/marketing/MarketingNav';

export const metadata = { title: 'Checkout' };

// Signed-in people go straight to Square checkout. Everyone else is sent to free sign-up first.
export default async function CheckoutStart({ searchParams }: { searchParams: Promise<{ plan?: string; promo?: string }> }) {
  const { plan, promo } = await searchParams;
  const def = parsePlanSlug(plan);
  if (!def) redirect('/pricing');
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/sign-up?plan=${planSlug(def)}`);

  const res = await startCheckout(user.id, user.email ?? null, { kind: 'plan', role: def.role, plan: def.key, promoCode: promo ?? null });
  if (res.ok) redirect(res.url);

  return (
    <div style={{ minHeight: '100vh', background: '#0A1024', color: '#fff' }}>
      <MarketingNav />
      <main style={{ maxWidth: 560, margin: '0 auto', padding: '120px 24px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 40, fontWeight: 800, margin: 0 }}>We could not start checkout.</h1>
        <p style={{ marginTop: 16, color: 'rgba(255,255,255,.85)', lineHeight: 1.55 }}>{res.error}</p>
        <Link href="/pricing" style={{ display: 'inline-block', marginTop: 24, padding: '14px 24px', borderRadius: 12, background: '#C6FF1A', color: '#0A1024', fontWeight: 700, textDecoration: 'none' }}>Back to pricing</Link>
      </main>
    </div>
  );
}
