'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatScores } from '@/lib/utils/format';

type Props = {
  kind: 'offer' | 'gift';
  rewardId: string | null;
  title: string;
  cost: number;
  balance: number;
  available: boolean;
  /** Shown instead of the button when it is not available, for example "Launching soon. Keep earning Scores." */
  unavailableNote: string;
};

const BUTTON: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: '44px', padding: '0 20px', borderRadius: '999px',
  border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 700, fontSize: '14px', cursor: 'pointer', textDecoration: 'none',
};
const QUIET: React.CSSProperties = { ...BUTTON, background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.24)' };
const NOTE: React.CSSProperties = { margin: 0, fontSize: '12px', lineHeight: 1.45, color: 'rgba(255,255,255,0.72)' };

/** Confirm, spend and show the result. Offer: reveals the tracked partner link. Gift card: the card is emailed. */
export function RedeemButton({ kind, rewardId, title, cost, balance, available, unavailableNote }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<'idle' | 'confirm' | 'busy' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  // One key for this confirm: a double tap spends once
  const key = useRef<string | null>(null);

  if (!available || !rewardId) return <p style={NOTE}>{unavailableNote}</p>;
  const short = cost - balance;
  if (short > 0) return <p style={NOTE}>{formatScores(short)} more Scores needed</p>;

  async function go() {
    setStep('busy');
    setError(null);
    key.current = key.current ?? crypto.randomUUID();
    try {
      const res = await fetch(kind === 'offer' ? '/api/rewards/unlock-offer' : '/api/rewards/redeem-gift-card', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rewardId, idempotencyKey: key.current }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; url?: string };
      if (!res.ok) { setError(body.error ?? 'Something went wrong. Please try again.'); setStep('confirm'); key.current = null; return; }
      setUrl(body.url ?? null);
      setStep('done');
      router.refresh();
    } catch {
      setError('Could not connect. Please try again.');
      setStep('confirm');
    }
  }

  if (step === 'done') {
    return kind === 'offer' && url ? (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <a href={url} target="_blank" rel="noopener noreferrer sponsored" style={BUTTON}>Open {title}</a>
        <p style={NOTE}>Unlocked. Shop through this link so the order is tracked.</p>
      </div>
    ) : (
      <p style={{ ...NOTE, color: '#C6FF1A' }}>Done. Your e-gift card is on its way to your email.</p>
    );
  }

  if (step === 'idle') return <button type="button" style={BUTTON} onClick={() => setStep('confirm')}>{kind === 'offer' ? 'Unlock' : 'Redeem'}</button>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <p style={{ ...NOTE, color: '#fff' }}>
        Spend {formatScores(cost)} Scores on {title}? You will have {formatScores(balance - cost)} left.
      </p>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button type="button" style={QUIET} onClick={() => { setStep('idle'); setError(null); }} disabled={step === 'busy'}>Cancel</button>
        <button type="button" style={BUTTON} onClick={go} disabled={step === 'busy'}>{step === 'busy' ? 'Working' : 'Confirm'}</button>
      </div>
      {error && <p role="alert" style={{ ...NOTE, color: '#F8509A' }}>{error}</p>}
    </div>
  );
}
