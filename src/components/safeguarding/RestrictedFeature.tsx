import Link from 'next/link';
import { ADULT_FEATURE_MESSAGES, adultFeatureAccess } from '@/lib/safeguarding/adult-features';

/** What a page shows instead of the feature. Shown before the feature loads any data. */
export function RestrictedFeature({ feature, reason }: { feature: string; reason: keyof typeof ADULT_FEATURE_MESSAGES }) {
  return (
    <section role="alert" style={{ maxWidth: 560, margin: '48px auto', padding: 24, borderRadius: 12, border: '1px solid rgba(255,255,255,0.12)', background: '#121A36', color: '#fff', fontFamily: "'Inter', sans-serif" }}>
      <h1 style={{ margin: '0 0 8px', fontSize: 22 }}>{feature} is not available</h1>
      <p style={{ margin: '0 0 16px', lineHeight: 1.5, color: 'rgba(255,255,255,0.8)' }}>{ADULT_FEATURE_MESSAGES[reason]}</p>
      <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 20px', borderRadius: 8, background: '#C6FF1A', color: '#0A1024', fontWeight: 700, textDecoration: 'none' }}>Back to Home</Link>
    </section>
  );
}

/** For pages: null when the person may use the feature, else the restricted screen. Call it first, before any feature query. */
export async function restrictedFeatureScreen(userId: string, feature: string) {
  const d = await adultFeatureAccess(userId);
  return d.eligible ? null : <RestrictedFeature feature={feature} reason={d.reason} />;
}
