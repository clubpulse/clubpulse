'use client';

import { useState } from 'react';
import { FEE_MODE_LABEL, feeBreakdown, pounds, type FeeMode } from '@/lib/payments/pricing';

type Sheet = { kind: 'analysis_review' | 'one_to_one'; title: string; blurb: string; pricePence: number; mode: FeeMode };
const card: React.CSSProperties = { background: '#121A36', border: '1px solid rgba(255,255,255,.12)', borderRadius: 16, padding: 20, color: '#fff' };

/** Public coach profile: Analysis and 1-to-1 are separate, each with an upfront Square checkout summary. */
export function BookCoach({ coachId, sheets, canBook, canUseScores }: { coachId: string; sheets: Sheet[]; canBook: boolean; canUseScores: boolean }) {
  const [promo, setPromo] = useState('');
  const [useScores, setUseScores] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');

  async function book(kind: Sheet['kind']) {
    setBusy(kind); setErr('');
    const r = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, coachId, promoCode: promo.trim() || null, scores: useScores ? 10_000_000 : 0 }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.url) { window.location.assign(j.url); return; }
    setErr(j.error ?? 'Could not start checkout.'); setBusy(null);
  }

  if (!sheets.length) return <div style={card}>This coach has not set prices yet.</div>;
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {sheets.map((s) => {
        const b = feeBreakdown(s.pricePence, s.mode);
        return (
          <section key={s.kind} style={card} aria-label={s.title}>
            <h2 style={{ fontSize: 22, margin: 0 }}>{s.title}</h2>
            <p style={{ margin: '6px 0 14px', color: 'rgba(255,255,255,.8)', fontSize: 14 }}>{s.blurb}</p>
            <div style={{ display: 'grid', gap: 6, padding: 14, borderRadius: 12, background: '#0A1024', fontSize: 14 }}>
              <Line l="Coach price" v={pounds(b.coachPricePence)} />
              {b.payerFeePence > 0 ? <Line l={`SHIFTUP Marketplace Fee (${FEE_MODE_LABEL[s.mode]})`} v={pounds(b.payerFeePence)} /> : <Line l="SHIFTUP Marketplace Fee" v="Paid by the coach" />}
              <Line l="You pay at Square UK checkout" v={pounds(b.payerPaysPence)} strong />
            </div>
            {canBook ? <button type="button" disabled={busy === s.kind} onClick={() => book(s.kind)} style={{ marginTop: 14, minHeight: 48, padding: '0 20px', borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 700, cursor: 'pointer', font: 'inherit' }}>{busy === s.kind ? 'Opening checkout' : 'Book and pay with Square'}</button> : <p style={{ margin: '14px 0 0', fontSize: 14, color: 'rgba(255,255,255,.8)' }}>A parent books and pays for junior accounts.</p>}
          </section>
        );
      })}
      {canBook ? (
        <div style={{ ...card, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Promo code (optional)
            <input value={promo} onChange={(e) => setPromo(e.target.value)} autoComplete="off" style={{ minHeight: 44, borderRadius: 10, border: '1px solid rgba(255,255,255,.25)', background: '#0A1024', color: '#fff', padding: '0 12px', font: 'inherit' }} />
          </label>
          {canUseScores ? <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44 }}><input type="checkbox" checked={useScores} onChange={(e) => setUseScores(e.target.checked)} style={{ width: 20, height: 20 }} /> Use my Scores (500 Scores = £1)</label> : null}
        </div>
      ) : null}
      {err ? <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{err}</p> : null}
    </div>
  );
}

function Line({ l, v, strong }: { l: string; v: string; strong?: boolean }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontWeight: strong ? 800 : 500, color: strong ? '#C6FF1A' : '#fff' }}><span>{l}</span><span>{v}</span></div>;
}
