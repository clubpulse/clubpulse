'use client';

import '@/components/phase10c/p10c.css';
/**
 * /merchant-wallet
 *
 * Club admin view — merchant wallet dashboard.
 * Shows Scores balance, recent payments received, and cashout request form.
 * Also the QR scanner to accept player payments.
 */

import { useState, useEffect, useRef } from 'react';
import { SCORES_PER_GBP, MIN_CASHOUT_SCORES, scoresToPence, cashoutQuote, CASHOUT_MARGIN } from '@/lib/types/scores';

type WalletData = {
  scores_balance:      number;
  lifetime_received:   number;
  pending_cashout:     number;
  available_gbp_pence: number;
};

type Payment = {
  id:            string;
  payer_id:      string;
  scores_amount: number;
  net_scores:    number;
  fee_scores:    number;
  description:   string | null;
  created_at:    string;
};

type ScanStep = 'idle' | 'scanning' | 'confirm' | 'processing' | 'done' | 'error';

// QR payload shape from player's app
type QrPayload = {
  type:          string;
  session_id:    string;
  scores_amount: number;
};

export default function MerchantWalletPage() {
  const [clubId, setClubId]         = useState<string | null>(null);
  const [wallet, setWallet]         = useState<WalletData | null>(null);
  const [payments, setPayments]     = useState<Payment[]>([]);
  const [cashoutAmt, setCashout]    = useState('');
  const [cashoutMsg, setCashoutMsg] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [scanStep, setScanStep]     = useState<ScanStep>('idle');
  const [scanned, setScanned]       = useState<QrPayload | null>(null);
  const [scanDesc, setScanDesc]     = useState('');
  const [scanError, setScanError]   = useState('');
  const [loading, setLoading]       = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load club_id from profile
  useEffect(() => {
    fetch('/api/profile')
      .then(r => r.json())
      .then(d => setClubId(d.club_id ?? null))
      .catch(() => {});
  }, []);

  // Load wallet when club_id known
  useEffect(() => {
    if (!clubId) return;
    fetchWallet();
    fetchPayments();
  }, [clubId]);

  async function fetchWallet() {
    const r = await fetch(`/api/scores/cashout?club_id=${clubId}`);
    if (r.ok) setWallet(await r.json());
  }

  async function fetchPayments() {
    const r = await fetch(`/api/scores/payments?club_id=${clubId}`);
    if (r.ok) setPayments(await r.json());
  }

  // ── QR scan: paste JSON payload from device camera app ──────────────────
  async function handlePasteQR() {
    setScanStep('scanning');
    setScanError('');
    // On mobile the camera app decodes the QR and the user pastes the result.
    // We use a textarea for paste input here; a future version uses jsQR + canvas.
    setTimeout(() => textareaRef.current?.focus(), 100);
  }

  async function handleQrInput(raw: string) {
    try {
      const payload: QrPayload = JSON.parse(raw.trim());
      if (payload.type !== 'clubpulse_scores_payment' || !payload.session_id) {
        setScanError('Not a valid SHIFTUP payment QR');
        return;
      }
      setScanned(payload);
      setScanStep('confirm');
    } catch {
      setScanError('Could not read QR data. Please try again.');
    }
  }

  async function handleConfirmPayment() {
    if (!scanned || !clubId) return;
    setScanStep('processing');
    setLoading(true);
    try {
      const r = await fetch('/api/scores/pay', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          session_id:  scanned.session_id,
          club_id:     clubId,
          description: scanDesc || 'Bar / club shop purchase',
        }),
      });
      const data = await r.json();
      if (!r.ok || !data.ok) {
        setScanError(data.error ?? 'Payment failed');
        setScanStep('error');
      } else {
        setScanStep('done');
        await fetchWallet();
        await fetchPayments();
      }
    } catch {
      setScanError('Network error. Please try again.');
      setScanStep('error');
    } finally {
      setLoading(false);
    }
  }

  async function handleCashout() {
    const amount = parseInt(cashoutAmt, 10);
    if (!amount || amount < MIN_CASHOUT_SCORES || !clubId) return;
    setLoading(true);
    const r = await fetch('/api/scores/cashout', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ club_id: clubId, scores_amount: amount }),
    });
    const data = await r.json();
    setLoading(false);
    setConfirming(false);
    if (data.ok) {
      setCashoutMsg(`Queued ${amount.toLocaleString()} Scores. Gross £${((data.gross_pence ?? 0) / 100).toFixed(2)}, margin £${((data.margin_pence ?? 0) / 100).toFixed(2)}, net £${(data.gbp_pence / 100).toFixed(2)}, arriving within 3 business days`);
      setCashout('');
      await fetchWallet();
    } else {
      setCashoutMsg(`${data.error ?? 'Cashout failed'}`);
    }
  }

  const gbpAvailable = wallet ? (wallet.available_gbp_pence / 100).toFixed(2) : '0.00';

  return (
    <div className="p10c p10c-page narrow">
      <header className="p10c-head">
        <h1>Merchant Wallet</h1>
        <p>Accept Scores payments and cash out to your bank</p>
      </header>

      {wallet && (
        <section className="p10c-plate p10c-pad" aria-label="Wallet balance">
          <span className="p10c-label">Available Scores</span>
          <p style={{ margin: '4px 0 14px', fontFamily: 'var(--p10c-display)', fontWeight: 800, fontSize: 40, lineHeight: 1, color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' }}>
            {wallet.scores_balance.toLocaleString()}
          </p>
          <div className="p10c-figures">
            <div className="p10c-figure"><span>≈ GBP value</span><b>£{gbpAvailable}</b></div>
            <div className="p10c-figure"><span>Pending cashout</span><b>{wallet.pending_cashout.toLocaleString()} pts</b></div>
            <div className="p10c-figure"><span>Lifetime received</span><b>{wallet.lifetime_received.toLocaleString()} pts</b></div>
          </div>
        </section>
      )}

      <section className="p10c-plate p10c-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="p10c-h2" style={{ margin: 0 }}>Accept a Payment</h2>

        {scanStep === 'idle' && (
          <button type="button" onClick={handlePasteQR} className="p10c-btn primary block">
            Scan Player QR
          </button>
        )}

        {scanStep === 'scanning' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p className="p10c-muted">
              Scan the player&apos;s QR code with your camera, then paste the result below:
            </p>
            <textarea
              ref={textareaRef}
              className="p10c-field"
              rows={3}
              aria-label="QR data"
              placeholder='Paste QR data here…'
              onChange={e => { if (e.target.value.includes('{')) handleQrInput(e.target.value); }}
            />
            {scanError && <p className="p10c-status" data-kind="err" role="alert">{scanError}</p>}
            <div><button type="button" onClick={() => setScanStep('idle')} className="p10c-btn sm">Cancel</button></div>
          </div>
        )}

        {scanStep === 'confirm' && scanned && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="p10c-figure">
              <b style={{ color: '#C6FF1A' }}>{scanned.scores_amount.toLocaleString()} Scores</b>
              <small>≈ £{(scoresToPence(scanned.scores_amount) / 100).toFixed(2)}</small>
            </div>
            <input
              className="p10c-field"
              aria-label="Description"
              placeholder="Description (e.g. 2× Cokes)"
              value={scanDesc}
              onChange={e => setScanDesc(e.target.value)}
            />
            <div className="p10c-actions">
              <button type="button" onClick={handleConfirmPayment} className="p10c-btn ok" style={{ flex: 1 }}>Confirm Payment</button>
              <button type="button" onClick={() => { setScanStep('idle'); setScanned(null); }} className="p10c-btn">Cancel</button>
            </div>
          </div>
        )}

        {scanStep === 'processing' && (
          <p className="p10c-muted" role="status" style={{ textAlign: 'center', padding: '12px 0' }}>Processing payment…</p>
        )}

        {scanStep === 'done' && (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }} role="status">
            <span className="p10c-tag" data-kind="ok">Received</span>
            <p className="p10c-status" data-kind="ok" style={{ fontSize: 15 }}>Payment received!</p>
            <button type="button" onClick={() => { setScanStep('idle'); setScanned(null); setScanDesc(''); }} className="p10c-btn primary">
              Accept another
            </button>
          </div>
        )}

        {scanStep === 'error' && (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }} role="alert">
            <p className="p10c-status" data-kind="err">{scanError}</p>
            <button type="button" onClick={() => { setScanStep('idle'); setScanError(''); }} className="p10c-btn primary">
              Try again
            </button>
          </div>
        )}
      </section>

      <section className="p10c-plate p10c-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 className="p10c-h2" style={{ margin: 0 }}>Cash Out</h2>
        <p className="p10c-muted">
          {SCORES_PER_GBP} Scores = £{(scoresToPence(SCORES_PER_GBP) / 100).toFixed(2)} face value, less a {Math.round(CASHOUT_MARGIN * 100)}% margin · Minimum {MIN_CASHOUT_SCORES} Scores · 3 business days
        </p>
        <div className="p10c-actions">
          <input
            className="p10c-field"
            type="number"
            min={MIN_CASHOUT_SCORES}
            max={wallet?.scores_balance ?? 0}
            value={cashoutAmt}
            onChange={e => { setCashout(e.target.value); setConfirming(false); }}
            aria-label="Scores to cash out"
            placeholder="Scores to cash out"
            style={{ flex: 1, width: 'auto', fontVariantNumeric: 'tabular-nums' }}
          />
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={loading || !cashoutAmt || parseInt(cashoutAmt) < MIN_CASHOUT_SCORES || parseInt(cashoutAmt) > (wallet?.scores_balance ?? 0)}
            className="p10c-btn primary"
          >
            Review
          </button>
        </div>
        {confirming && parseInt(cashoutAmt) >= MIN_CASHOUT_SCORES && (() => {
          const q = cashoutQuote(parseInt(cashoutAmt, 10));
          const gbp = (pence: number) => `£${(pence / 100).toFixed(2)}`;
          return (
            <div role="group" aria-label="Confirm cash-out" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <p className="p10c-muted">Scores to cash out: {q.scores.toLocaleString()}</p>
              <p className="p10c-muted">Gross value: {gbp(q.grossPence)}</p>
              <p className="p10c-muted">SHIFTUP margin ({Math.round(CASHOUT_MARGIN * 100)}%): {gbp(q.marginPence)}</p>
              <p className="p10c-muted"><b>You receive: {gbp(q.netPence)}</b></p>
              <div className="p10c-actions">
                <button type="button" onClick={handleCashout} disabled={loading} className="p10c-btn primary">Confirm cash-out</button>
                <button type="button" onClick={() => setConfirming(false)} disabled={loading} className="p10c-btn">Cancel</button>
              </div>
            </div>
          );
        })()}
        {cashoutMsg && <p className="p10c-muted" role="status" style={{ color: '#fff' }}>{cashoutMsg}</p>}
      </section>

      {payments.length > 0 && (
        <section>
          <h2 className="p10c-h2">Recent Payments</h2>
          <ul className="p10c-list">
            {payments.slice(0, 10).map(p => (
              <li key={p.id} className="p10c-row" style={{ ['--k' as string]: '#4ade80' }}>
                <div>
                  <b>{p.description ?? 'Purchase'}</b>
                  <small>
                    {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </small>
                </div>
                <div style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  <b style={{ display: 'block', color: '#C6FF1A' }}>+{p.net_scores.toLocaleString()}</b>
                  <small>{p.fee_scores} fee</small>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
