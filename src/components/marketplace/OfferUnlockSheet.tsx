'use client';

import { useEffect, useRef, useState } from 'react';
import { AppIcon } from '@/components/app/AppIcon';
import { useDialog } from '@/components/ui/useDialog';
import { formatScores } from '@/lib/utils/format';
import { extractOfferHeadline, formatOfferExpiry } from '@/lib/rewards/offerHeadline';
import { offerTermsDisplay } from '@/lib/rewards/offerTerms';
import { usageForOffer } from '@/lib/rewards/offerUsage';
import type { MemberOfferView } from '@/lib/awin/promotions';

const H2: React.CSSProperties = { margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '22px', color: '#fff' };
const HEADLINE: React.CSSProperties = { margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '36px', lineHeight: 1.05, letterSpacing: 0, color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' };
const P: React.CSSProperties = { margin: 0, fontSize: '14px', lineHeight: 1.45, color: 'rgba(255,255,255,0.72)' };
const NOTE: React.CSSProperties = { margin: 0, fontSize: '12px', lineHeight: 1.45, color: 'rgba(255,255,255,0.72)' };
const BUTTON: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '44px', padding: '0 18px', borderRadius: '8px',
  border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 700, fontSize: '14px', cursor: 'pointer', textDecoration: 'none',
};
const QUIET: React.CSSProperties = { ...BUTTON, background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.24)' };
const CODE: React.CSSProperties = {
  margin: 0, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '18px', fontWeight: 700, letterSpacing: '0.06em',
  color: '#fff', background: '#0A1024', border: '1px solid rgba(255,255,255,0.24)', borderRadius: '8px', padding: '12px', textAlign: 'center', fontVariantNumeric: 'tabular-nums',
  userSelect: 'all',
};
const USAGE: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start', minHeight: '22px', padding: '0 8px',
  borderRadius: '4px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em',
  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.28)', color: 'rgba(255,255,255,0.86)',
};

export function OfferUnlockSheet({ offer, balance, onClose, onUnlocked }: {
  offer: MemberOfferView;
  balance: number;
  onClose: () => void;
  onUnlocked: (next: MemberOfferView, balance: number) => void;
}) {
  const ref = useDialog(true, onClose);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const key = useRef<string | null>(null);
  const { headline } = extractOfferHeadline(offer);
  const short = offer.scoreCost - balance;
  const expiry = formatOfferExpiry(offer.endDate);
  const usage = usageForOffer(offer);
  const termsText = offerTermsDisplay(offer.terms);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  async function copyCode() {
    if (!offer.voucherCode) return;
    try {
      await navigator.clipboard.writeText(offer.voucherCode);
      setCopied(true);
    } catch {
      setError('Select the code to copy it.');
    }
  }

  async function unlock() {
    if (short > 0) {
      setError(`${formatScores(short)} more Scores needed`);
      return;
    }
    setBusy(true);
    setError(null);
    key.current = key.current ?? crypto.randomUUID();
    try {
      const res = await fetch('/api/rewards/unlock-offer', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promotionId: offer.promotionId, idempotencyKey: key.current }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; voucherCode?: string; shopUrl?: string; url?: string; balance?: number };
      if (!res.ok) { setError(body.error ?? 'Something went wrong. Please try again.'); setBusy(false); key.current = null; return; }
      onUnlocked({
        ...offer, unlocked: true, voucherCode: body.voucherCode, shopUrl: body.shopUrl ?? body.url,
      }, typeof body.balance === 'number' ? body.balance : balance);
      setBusy(false);
    } catch {
      setError('Could not connect. Please try again.');
      setBusy(false);
    }
  }

  return (
    <>
      <div onClick={onClose} className="app-scrim" aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={`${offer.advertiserName} offer`} tabIndex={-1} className="app-sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0 }}>
            <h2 style={H2}>{offer.advertiserName}</h2>
            <p style={HEADLINE}>{headline}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="app-sheet-close">
            <AppIcon name="close" size={16} stroke={2.2} draw={false} />
          </button>
        </div>
        <p style={P}>{offer.title}</p>
        <span style={USAGE}>{usage.usageLabel}</span>
        <section className="offer-terms" aria-labelledby="offer-terms-heading">
          <h3 id="offer-terms-heading" className="offer-terms-head">
            <AppIcon name="file" size={14} draw={false} />
            Terms & conditions
          </h3>
          <p className="offer-terms-body">{termsText}</p>
          {expiry && <p className="offer-terms-meta">{expiry}</p>}
          <p className="offer-terms-meta">{usage.usageLabel}</p>
        </section>

        {offer.unlocked ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' }}>
            {offer.voucherCode && <p style={CODE}>{offer.voucherCode}</p>}
            <div className="offer-sheet-actions">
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
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
            <button type="button" style={{ ...BUTTON, width: '100%', opacity: busy ? 0.7 : 1 }} onClick={unlock} disabled={busy}>
              {busy ? 'Working' : `Unlock for ${formatScores(offer.scoreCost)} Scores`}
            </button>
            {short > 0 && !error && <p style={NOTE}>{formatScores(short)} more Scores needed</p>}
          </div>
        )}
        {error && <p role="alert" style={{ ...NOTE, color: '#F8509A' }}>{error}</p>}
      </div>
    </>
  );
}
