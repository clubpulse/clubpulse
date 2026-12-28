'use client';

import { useState } from 'react';
import '@/components/phase09b/p9b.css';
import { FEE_MODE_LABEL, feeBreakdown, pounds, type FeeMode } from '@/lib/payments/pricing';

type Sheet = { kind: 'analysis_review' | 'one_to_one'; title: string; blurb: string; pricePence: number; mode: FeeMode };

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

  if (!sheets.length) return <div className="p9b-plate" style={{ color: '#fff' }}><p style={{ margin: 0 }}>This coach has not set prices yet.</p></div>;
  return (
    <div className="p9b" style={{ maxWidth: 'none' }}>
      {sheets.map((s) => {
        const b = feeBreakdown(s.pricePence, s.mode);
        return (
          <section key={s.kind} className="p9b-plate" aria-label={s.title}>
            <h2>{s.title}</h2>
            <p>{s.blurb}</p>
            <div style={{ display: 'grid', gap: 6, padding: 14, marginTop: 14, borderRadius: 8, background: '#252925', border: '1px solid rgba(255,255,255,.12)', fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>
              <Line l="Coach price" v={pounds(b.coachPricePence)} />
              {b.payerFeePence > 0 ? <Line l={`SHIFTUP Marketplace Fee (${FEE_MODE_LABEL[s.mode]})`} v={pounds(b.payerFeePence)} /> : <Line l="SHIFTUP Marketplace Fee" v="Paid by the coach" />}
              <Line l="You pay at Square UK checkout" v={pounds(b.payerPaysPence)} strong />
            </div>
            {canBook ? <button type="button" disabled={busy === s.kind} onClick={() => book(s.kind)} className="p9b-btn primary">{busy === s.kind ? 'Opening checkout' : 'Book and pay with Square'}</button> : <p>A parent books and pays for junior accounts.</p>}
          </section>
        );
      })}
      {canBook ? (
        <div className="p9b-plate" style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Promo code (optional)
            <input value={promo} onChange={(e) => setPromo(e.target.value)} autoComplete="off" style={{ minHeight: 44, borderRadius: 8, border: '1px solid rgba(255,255,255,.25)', background: '#0A1024', color: '#fff', padding: '0 12px', font: 'inherit' }} />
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
