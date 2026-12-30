// Shown in place of a Wellness page, or one card on it, when the server says this junior may not use it yet.
// Plain words, no blame, and a way forward. The decision itself comes from src/lib/wellness/eligibility.ts.
import Link from 'next/link';
import type { WellnessDecision } from '@/lib/wellness/eligibility';

export function WellnessNotice({ decision }: { decision: WellnessDecision }) {
  return (
    <section role="note" aria-label="Not available yet" data-wellness-denied={decision.reason} style={{ background: '#fff', color: '#101211', borderLeft: '3px solid #F472B6', borderRadius: 0, padding: 16, borderTop: '1px solid #dedfd9' }}>
      <p style={{ margin: 0, lineHeight: 1.5 }}>{decision.message ?? 'This is not available on your account yet.'}</p>
      <p style={{ margin: '8px 0 0', fontSize: 14 }}>Support is always open to you. <Link href="/support" style={{ color: '#10251E', fontWeight: 700 }}>Who to talk to</Link>.</p>
    </section>
  );
}
