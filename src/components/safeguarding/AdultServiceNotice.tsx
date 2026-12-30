// Shown in place of an adult-only service page when the server refuses it. Plain words, and a way forward.
import Link from 'next/link';
import type { AdultDecision } from '@/lib/safeguarding/adult-services';

export function AdultServiceNotice({ decision }: { decision: Extract<AdultDecision, { allowed: false }> }) {
  return (
    <section role="note" aria-label="Not available on this account" data-adult-service-denied={decision.reason} style={{ maxWidth: 560, background: '#111936', borderLeft: '3px solid #F472B6', borderRadius: 10, padding: 16, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)', display: 'grid', gap: 8 }}>
      <h1 style={{ margin: 0, fontSize: 20 }}>Not available on this account</h1>
      <p style={{ margin: 0, lineHeight: 1.5 }}>{decision.message}</p>
      <p style={{ margin: 0, fontSize: 14 }}><Link href="/dashboard" style={{ color: '#C6FF1A' }}>Back to your dashboard</Link></p>
    </section>
  );
}
