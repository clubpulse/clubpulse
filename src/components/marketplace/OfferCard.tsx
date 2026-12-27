'use client';

import { useRef, useState } from 'react';
import { AppIcon } from '@/components/app/AppIcon';
import { formatScores } from '@/lib/utils/format';
import type { MemberOfferView } from '@/lib/awin/promotions';

const CARD: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px', borderRadius: '16px', background: '#121A36', border: '1px solid rgba(255,255,255,0.12)' };
const H3: React.CSSProperties = { margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '16px', color: '#fff' };
const P: React.CSSProperties = { margin: 0, fontSize: '13px', lineHeight: 1.45, color: 'rgba(255,255,255,0.72)' };
const BADGE: React.CSSProperties = { alignSelf: 'flex-start', fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#C6FF1A' };
const COST: React.CSSProperties = { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '22px', color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' };
const BUTTON: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '44px', padding: '0 20px', borderRadius: '999px',
  border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 700, fontSize: '14px', cursor: 'pointer', textDecoration: 'none',
};
const QUIET: React.CSSProperties = { ...BUTTON, background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.24)' };
const NOTE: React.CSSProperties = { margin: 0, fontSize: '12px', lineHeight: 1.45, color: 'rgba(255,255,255,0.72)' };
const CODE: React.CSSProperties = { margin: 0, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '18px', fontWeight: 700, letterSpacing: '0.06em', color: '#fff', background: '#0A1024', border: '1px solid rgba(198,255,26,0.35)', borderRadius: '12px', padding: '10px 12px', textAlign: 'center' };

export function OfferCard({ offer, balance, onUnlocked }: {
  offer: MemberOfferView;
  balance: number;
  onUnlocked: (next: MemberOfferView, balance: number) => void;
}) {
  const [step, setStep] = useState<'idle' | 'confirm' | 'busy'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const key = useRef<string | null>(null);
  const short = offer.scoreCost - balance;

  async function copyCode() {
    if (!offer.voucherCode) return;
    try {
      await navigator.clipboard.writeText(offer.voucherCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError('Select the code to copy it.');
    }
  }

  async function unlock() {
    setStep('busy');
    setError(null);
    key.current = key.current ?? crypto.randomUUID();
    try {
      const res = await fetch('/api/rewards/unlock-offer', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promotionId: offer.promotionId, idempotencyKey: key.current }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; voucherCode?: string; shopUrl?: string; url?: string; balance?: number };
      if (!res.ok) { setError(body.error ?? 'Something went wrong. Please try again.'); setStep('confirm'); key.current = null; return; }
      onUnlocked({
        ...offer, unlocked: true, voucherCode: body.voucherCode, shopUrl: body.shopUrl ?? body.url,
      }, typeof body.balance === 'number' ? body.balance : balance);
    } catch {
      setError('Could not connect. Please try again.');
      setStep('confirm');
    }
  }

  return (
    <div style={CARD}>
      <span style={BADGE}>{offer.badge}</span>
      <h3 style={H3}>{offer.advertiserName}</h3>
      <p style={P}>{offer.title}</p>
      <span style={COST}>{offer.unlocked ? 'Unlocked' : `${formatScores(offer.scoreCost)} Scores`}</span>

      {offer.unlocked ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {offer.voucherCode && <p style={CODE}>{offer.voucherCode}</p>}
          {offer.voucherCode && (
            <button type="button" style={QUIET} onClick={copyCode}>
              <AppIcon name={copied ? 'check' : 'copy'} size={16} draw={false} />
              {copied ? 'Copied' : 'Copy code'}
            </button>
          )}
          {offer.shopUrl && (
            <a href={offer.shopUrl} target="_blank" rel="noopener noreferrer sponsored" style={BUTTON}>
              Shop at {offer.advertiserName}
            </a>
          )}
        </div>
      ) : short > 0 ? (
        <p style={NOTE}>{formatScores(short)} more Scores needed</p>
      ) : step === 'idle' ? (
        <button type="button" style={BUTTON} onClick={() => setStep('confirm')}>Unlock</button>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <p style={{ ...NOTE, color: '#fff' }}>
            Spend {formatScores(offer.scoreCost)} Scores on {offer.advertiserName}? You will have {formatScores(balance - offer.scoreCost)} left.
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" style={QUIET} onClick={() => { setStep('idle'); setError(null); }} disabled={step === 'busy'}>Cancel</button>
            <button type="button" style={BUTTON} onClick={unlock} disabled={step === 'busy'}>{step === 'busy' ? 'Working' : 'Confirm'}</button>
          </div>
        </div>
      )}
      {error && <p role="alert" style={{ ...NOTE, color: '#F8509A' }}>{error}</p>}
    </div>
  );
}
