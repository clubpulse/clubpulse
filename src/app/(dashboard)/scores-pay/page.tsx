'use client';

import '@/components/phase10c/p10c.css';
/**
 * /scores-pay
 *
 * Player-facing QR payment screen.
 * 1. Player enters how many Scores to spend
 * 2. App generates a QR code
 * 3. Merchant scans it → payment fires
 * 4. Screen updates with confirmation
 */

import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { scoresToPence } from '@/lib/types/scores';

type Step = 'amount' | 'qr' | 'confirmed' | 'error';

type SessionData = {
  session_id:    string;
  scores_amount: number;
  expires_at:    string;
  qr_payload:    string;
};

export default function ScoresPayPage() {
  const [step, setStep]           = useState<Step>('amount');
  const [inputAmount, setInput]   = useState('');
  const [balance, setBalance]     = useState<number | null>(null);
  const [session, setSession]     = useState<SessionData | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [errorMsg, setErrorMsg]   = useState('');
  const [secondsLeft, setSeconds] = useState(300);
  const [loading, setLoading]     = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch current balance
  useEffect(() => {
    fetch('/api/profile/wallet')
      .then(r => r.json())
      .then(d => setBalance(d.flexi_balance ?? 0))
      .catch(() => setBalance(null));
  }, []);

  // Countdown timer while QR is displayed
  useEffect(() => {
    if (step !== 'qr') return;
    timerRef.current = setInterval(() => {
      setSeconds(s => {
        if (s <= 1) {
          clearInterval(timerRef.current!);
          setStep('error');
          setErrorMsg('QR code expired. Please generate a new one.');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current!);
  }, [step]);

  // Poll for payment confirmation while QR is shown
  useEffect(() => {
    if (step !== 'qr' || !session) return;
    const poll = setInterval(async () => {
      const r = await fetch(`/api/scores/session/status?session_id=${session.session_id}`);
      if (!r.ok) return;
      const d = await r.json();
      if (d.is_used) {
        clearInterval(poll);
        setStep('confirmed');
      }
    }, 2000);
    return () => clearInterval(poll);
  }, [step, session]);

  async function handleGenerateQR() {
    const amount = parseInt(inputAmount, 10);
    if (!amount || amount < 1) return;
    setLoading(true);
    try {
      const r = await fetch('/api/scores/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scores_amount: amount }),
      });
      const data = await r.json();
      if (!r.ok) {
        setErrorMsg(data.error === 'insufficient_balance'
          ? `Not enough Scores. Your balance: ${data.balance}`
          : data.error ?? 'Failed to create payment session');
        setStep('error');
        return;
      }
      setSession(data);
      const url = await QRCode.toDataURL(data.qr_payload, { width: 280, margin: 2 });
      setQrDataUrl(url);
      setSeconds(300);
      setStep('qr');
    } catch {
      setErrorMsg('Something went wrong. Please try again.');
      setStep('error');
    } finally {
      setLoading(false);
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const reset = () => { setStep('amount'); setInput(''); setSession(null); };
  const equivalent = (n: number) => (scoresToPence(n) / 100).toFixed(2);

  return (
    <div className="p10c p10c-page narrow">
      <header className="p10c-head">
        <h1>Pay with Scores</h1>
        {balance !== null && (
          <p>
            Balance: <b style={{ color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' }}>{balance.toLocaleString()} Scores</b>
          </p>
        )}
      </header>

      {step === 'amount' && (
        <div className="p10c-plate p10c-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <label className="p10c-fieldgroup">
            <span className="p10c-label">How many Scores?</span>
            <input
              className="p10c-field"
              type="number"
              min={1}
              max={balance ?? 99999}
              value={inputAmount}
              onChange={e => setInput(e.target.value)}
              placeholder="e.g. 200"
              style={{ fontSize: 18, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
            />
          </label>

          <div className="p10c-amounts" role="group" aria-label="Quick amounts">
            {[50, 100, 200, 500].map(amt => (
              <button key={amt} type="button" onClick={() => setInput(String(amt))} aria-pressed={inputAmount === String(amt)}>
                {amt}
              </button>
            ))}
          </div>

          {inputAmount && (
            <p className="p10c-muted">
              ≈ £{equivalent(parseInt(inputAmount))} equivalent
            </p>
          )}

          <button
            type="button"
            onClick={handleGenerateQR}
            disabled={loading || !inputAmount || parseInt(inputAmount) < 1}
            className="p10c-btn primary block"
          >
            {loading ? 'Generating…' : 'Generate QR Code'}
          </button>
        </div>
      )}

      {step === 'qr' && session && (
        <div className="p10c-plate p10c-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', textAlign: 'center' }}>
          <div className="p10c-qr">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {qrDataUrl && <img src={qrDataUrl} alt="Payment QR" width={280} height={280} />}
          </div>

          <div className="p10c-figure" style={{ width: '100%' }}>
            <b style={{ color: '#C6FF1A' }}>{session.scores_amount.toLocaleString()} Scores</b>
            <small>≈ £{equivalent(session.scores_amount)}</small>
          </div>

          <p className="p10c-status" data-kind={secondsLeft < 60 ? 'err' : undefined} role="timer" style={{ fontVariantNumeric: 'tabular-nums' }}>
            Expires in {mins}:{secs}
          </p>

          <p className="p10c-muted">Show this to the barman to complete payment</p>

          <button type="button" onClick={reset} className="p10c-btn">Cancel</button>
        </div>
      )}

      {step === 'confirmed' && session && (
        <div className="p10c-plate p10c-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', textAlign: 'center' }} role="status">
          <span className="p10c-tag" data-kind="ok">Confirmed</span>
          <h2 className="p10c-h2" style={{ fontSize: 22, margin: 0 }}>Payment confirmed!</h2>
          <p className="p10c-muted">
            <b style={{ color: '#C6FF1A' }}>{session.scores_amount.toLocaleString()} Scores</b> spent
          </p>
          <button type="button" onClick={reset} className="p10c-btn primary">Done</button>
        </div>
      )}

      {step === 'error' && (
        <div className="p10c-plate p10c-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', textAlign: 'center' }} role="alert">
          <span className="p10c-tag" data-kind="err">Could not complete</span>
          <p className="p10c-muted">{errorMsg}</p>
          <button type="button" onClick={() => { setStep('amount'); setErrorMsg(''); }} className="p10c-btn primary">Try again</button>
        </div>
      )}
    </div>
  );
}
