// Shown in place of a Wellness page, or one card on it, when the server says this junior may not use it yet.
// Plain words, no blame, and a way forward. The decision itself comes from src/lib/wellness/eligibility.ts.
import Link from 'next/link';
import type { WellnessDecision } from '@/lib/wellness/eligibility';

export function WellnessNotice({ decision }: { decision: WellnessDecision }) {
  return (
    <section role="note" aria-label="Not available yet" data-wellness-denied={decision.reason} style={{ background: '#111936', borderLeft: '3px solid #F472B6', borderRadius: 10, padding: 16, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)' }}>
      <p style={{ margin: 0, lineHeight: 1.5 }}>{decision.message ?? 'This is not available on your account yet.'}</p>
      <p style={{ margin: '8px 0 0', fontSize: 14 }}>Support is always open to you. <Link href="/support" style={{ color: '#C6FF1A' }}>Who to talk to</Link>.</p>
    </section>
  );
}
