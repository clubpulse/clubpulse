import Link from 'next/link';
import '@/components/phase10c/p10c.css';

/**
 * Shown in place of a paid feature. Inside the phone app there is no link to the payment page:
 * app stores do not allow an app to send people to pay elsewhere.
 */
export function PlanNeeded({ feature, inApp }: { feature: string; inApp: boolean }) {
  return (
    <div className="p10c" style={{ maxWidth: 560, margin: '40px auto' }}>
      <div className="p10c-plate p10c-pad" style={{ display: 'grid', gap: 12, borderTop: '3px solid var(--p10c-lime)' }}>
        <h2 className="p10c-h2" style={{ margin: 0 }}>{feature} is part of a paid plan</h2>
        <p className="p10c-muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
          It covers analysis on your own phone, coaching, and AI analysis sessions. Scores, rewards, the Academy and your club
          tools stay free.
        </p>
        {inApp ? (
          <p className="p10c-muted" style={{ fontSize: 14 }}>You can manage your plan from your account on the SHIFTUP website.</p>
        ) : (
          <div className="p10c-actions"><Link href="/plan" className="p10c-btn primary">See plans</Link></div>
        )}
      </div>
    </div>
  );
}
