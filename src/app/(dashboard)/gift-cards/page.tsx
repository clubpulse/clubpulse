'use client';

import '@/components/phase10c/p10c.css';
/**
 * /gift-cards
 *
 * Player redeems Scores for gift cards via Tango Card.
 * Shows available gift cards, lets the player redeem, and displays the voucher code.
 */

import { useState, useEffect } from 'react';

type GiftCard = {
  id:               string;
  title:            string;
  description:      string | null;
  image_url:        string | null;
  creds_cost:       number;
  tango_amount_gbp: number;
};

type VoucherResult = {
  redemption_id:          string;
  scores_spent:           number;
  balance_after:          number;
  // manual: the card is ordered by hand and emailed later, so there is no code to show yet
  manual?:                boolean;
  message?:               string;
  voucher: {
    token?:                   string | null;
    redemption_instructions?: string | null;
    expiry?:                  string | null;
  };
};

type Step = 'browse' | 'confirm' | 'processing' | 'voucher' | 'error';

const BRAND_COLOURS: Record<string, string> = {
  amazon:   '#FF9900',
  tesco:    '#00539F',
  nike:     '#111111',
  jd:       '#E31B22',
  deliveroo:'#00CCBC',
};

function cardColour(title: string): string {
  const t = title.toLowerCase();
  for (const [key, col] of Object.entries(BRAND_COLOURS)) {
    if (t.includes(key)) return col;
  }
  return '#C6FF1A';
}

export default function GiftCardsPage() {
  const [cards, setCards]         = useState<GiftCard[]>([]);
  const [balance, setBalance]     = useState<number | null>(null);
  const [selected, setSelected]   = useState<GiftCard | null>(null);
  const [step, setStep]           = useState<Step>('browse');
  const [voucher, setVoucher]     = useState<VoucherResult | null>(null);
  const [error, setError]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [copied, setCopied]       = useState(false);
  const [cardsReady, setCardsReady] = useState(false);
  const [cardsError, setCardsError] = useState(false);

  useEffect(() => {
    // Load gift cards from marketplace
    fetch('/api/marketplace/rewards?category=gift_card')
      .then(async (r) => {
        if (!r.ok) { setCardsError(true); setCards([]); return; }
        const d = await r.json();
        setCards(Array.isArray(d) ? d : (d.rewards ?? []));
      })
      .catch(() => { setCardsError(true); setCards([]); })
      .finally(() => setCardsReady(true));

    // Load balance
    fetch('/api/profile/wallet')
      .then(r => r.json())
      .then(d => setBalance(d.flexi_balance ?? 0))
      .catch(() => {});
  }, []);

  async function handleRedeem() {
    if (!selected) return;
    setStep('processing');
    setLoading(true);
    try {
      const r = await fetch('/api/scores/redeem-gift-card', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ reward_id: selected.id }),
      });
      const data = await r.json();
      if (!r.ok || !data.ok) {
        setError(data.error ?? 'Redemption failed');
        setStep('error');
        return;
      }
      setVoucher(data);
      setBalance(data.balance_after);
      setStep('voucher');
    } catch {
      setError('Something went wrong. Please try again.');
      setStep('error');
    } finally {
      setLoading(false);
    }
  }

  async function copyToken(token: string) {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback: select the text
    }
  }

  return (
    <div className="p10c p10c-page narrow">
      <header className="p10c-head">
        <h1>Gift Cards</h1>
        <p>
          Redeem your Scores for real gift cards
          {balance !== null && (
            <> · <b style={{ color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' }}>{balance.toLocaleString()} Scores available</b></>
          )}
        </p>
      </header>

      {step === 'browse' && (
        <ul className="p10c-list">
          {!cardsReady && (
            <li className="p10c-note p10c-plate" data-kind="loading"><span role="status">Loading gift cards…</span></li>
          )}
          {cardsReady && cardsError && (
            <li className="p10c-note p10c-plate" data-kind="err"><span role="status">Gift cards could not be loaded.</span></li>
          )}
          {cardsReady && !cardsError && cards.length === 0 && (
            <li className="p10c-note p10c-plate"><span role="status">No gift cards are available right now.</span></li>
          )}
          {cards.map(card => {
            const canAfford = balance !== null && balance >= card.creds_cost;
            return (
              <li key={card.id}>
                <button
                  type="button"
                  className="p10c-row-btn p10c-plate"
                  disabled={!canAfford}
                  onClick={() => { if (canAfford) { setSelected(card); setStep('confirm'); } }}
                  style={{ width: '100%', padding: '12px 14px', opacity: canAfford ? 1 : 0.6, borderLeft: `4px solid ${cardColour(card.title)}`, textAlign: 'left' }}
                >
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontWeight: 700, fontSize: 15, color: '#fff' }}>{card.title}</span>
                    {card.description && <span className="p10c-muted" style={{ display: 'block' }}>{card.description}</span>}
                  </span>
                  <span style={{ textAlign: 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                    <b style={{ display: 'block', fontSize: 18, color: '#C6FF1A' }}>{card.creds_cost.toLocaleString()}</b>
                    <small className="p10c-muted">Scores</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {step === 'confirm' && selected && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="p10c-head" style={{ ['--k' as string]: cardColour(selected.title) }}>
            <h2>{selected.title}</h2>
            <p>£{selected.tango_amount_gbp?.toFixed(2)} gift card</p>
          </div>

          <div className="p10c-plate p10c-pad">
            <div className="p10c-row" style={{ ['--k' as string]: '#C6FF1A' }}>
              <span>Cost</span>
              <b style={{ fontVariantNumeric: 'tabular-nums' }}>{selected.creds_cost.toLocaleString()} Scores</b>
            </div>
            <div className="p10c-row" style={{ ['--k' as string]: 'rgba(255,255,255,0.3)' }}>
              <span>Balance after</span>
              <b style={{ fontVariantNumeric: 'tabular-nums' }}>{((balance ?? 0) - selected.creds_cost).toLocaleString()} Scores</b>
            </div>
          </div>

          <p className="p10c-muted">
            Your gift card code will appear immediately and also be emailed to you. This action cannot be undone.
          </p>

          <div className="p10c-actions">
            <button type="button" onClick={handleRedeem} disabled={loading} className="p10c-btn primary" style={{ flex: 1 }}>
              Confirm Redemption
            </button>
            <button type="button" onClick={() => { setSelected(null); setStep('browse'); }} className="p10c-btn">
              Back
            </button>
          </div>
        </div>
      )}

      {step === 'processing' && (
        <p className="p10c-note p10c-plate" data-kind="loading" role="status">Issuing your gift card…</p>
      )}

      {step === 'voucher' && voucher && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="p10c-head" style={{ ['--k' as string]: '#4ade80' }}>
            <h2>{voucher.manual ? 'Gift card ordered!' : 'Gift card issued!'}</h2>
            <p>{voucher.scores_spent.toLocaleString()} Scores spent</p>
          </div>

          {voucher.manual && (
            <p className="p10c-note p10c-plate" data-kind="lime" role="status">
              {voucher.message ?? 'We will email your gift card to you within 2 working days.'}
            </p>
          )}

          {voucher.voucher.token && (
            <div className="p10c-plate p10c-pad" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span className="p10c-label">Your code</span>
              <p className="p10c-code">{voucher.voucher.token}</p>
              <div>
                <button type="button" onClick={() => copyToken(voucher.voucher.token!)} className="p10c-btn sm primary">
                  {copied ? 'Copied' : 'Copy code'}
                </button>
              </div>
            </div>
          )}

          {voucher.voucher.redemption_instructions && (
            <div className="p10c-plate p10c-pad">
              <span className="p10c-label">How to use</span>
              <p className="p10c-muted" style={{ marginTop: 4 }}>{voucher.voucher.redemption_instructions}</p>
            </div>
          )}

          {voucher.voucher.expiry && (
            <p className="p10c-muted" style={{ textAlign: 'center' }}>
              Expires: {new Date(voucher.voucher.expiry).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}

          <p className="p10c-muted" style={{ textAlign: 'center' }}>A copy has also been sent to your email address.</p>

          <button type="button" onClick={() => { setStep('browse'); setVoucher(null); setSelected(null); }} className="p10c-btn primary block">
            Redeem another
          </button>
        </div>
      )}

      {step === 'error' && (
        <div className="p10c-plate p10c-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', textAlign: 'center' }} role="alert">
          <span className="p10c-tag" data-kind="err">Could not complete</span>
          <p className="p10c-muted">{error}</p>
          <button type="button" onClick={() => { setStep('browse'); setError(''); setSelected(null); }} className="p10c-btn primary">
            Back to gift cards
          </button>
        </div>
      )}
    </div>
  );
}
