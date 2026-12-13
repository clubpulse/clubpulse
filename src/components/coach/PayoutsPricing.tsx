'use client';

import { useCallback, useEffect, useState } from 'react';
import { FEE_MODES, FEE_MODE_LABEL, SUGGESTED_BANDS, feeBreakdown, pounds, type FeeMode, type SheetKind } from '@/lib/payments/pricing';

type Sheet = { price_pence: number; fee_mode: FeeMode } | null;
type Account = { holder: string; sortCode: string; accountNumber: string } | null;
type Totals = { pending: number; available: number; paid: number };

const card: React.CSSProperties = { background: '#121A36', border: '1px solid rgba(255,255,255,.12)', borderRadius: 16, padding: 20, color: '#fff' };
const input: React.CSSProperties = { minHeight: 48, borderRadius: 10, border: '1px solid rgba(255,255,255,.25)', background: '#0A1024', color: '#fff', padding: '0 14px', font: 'inherit', width: '100%', boxSizing: 'border-box' };
const lime: React.CSSProperties = { minHeight: 48, padding: '0 20px', borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 700, cursor: 'pointer', font: 'inherit' };

/** Coach menu: Payouts & Pricing. Two price sheets, a 5% fee choice per sheet, UK bank details, live ledger. */
export function PayoutsPricing() {
  const [sheets, setSheets] = useState<Record<SheetKind, Sheet>>({ analysis: null, one_to_one: null });
  const [account, setAccount] = useState<Account>(null);
  const [totals, setTotals] = useState<Totals>({ pending: 0, available: 0, paid: 0 });
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const [p, a, l] = await Promise.all([fetch('/api/coach/pricing'), fetch('/api/coach/payout-account'), fetch('/api/coach/payouts')]);
    if (p.ok) { const j = await p.json(); setSheets({ analysis: j.analysis, one_to_one: j.one_to_one }); }
    if (a.ok) setAccount((await a.json()).account);
    if (l.ok) setTotals((await l.json()).totals);
    setLoaded(true);
  }, []);
  useEffect(() => { const t = setTimeout(() => void load(), 0); return () => clearTimeout(t); }, [load]);

  return (
    <div style={{ display: 'grid', gap: 24, maxWidth: 880 }}>
      <section aria-label="Earnings" style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        {([['Pending', totals.pending, '#FBBF24'], ['Available', totals.available, '#C6FF1A'], ['Paid', totals.paid, '#fff']] as const).map(([l, v, c]) => (
          <div key={l} style={card}><div style={{ fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,.8)' }}>{l}</div><div style={{ fontFamily: 'var(--font-syne)', fontWeight: 800, fontSize: 32, color: c, marginTop: 6 }}>{loaded ? pounds(v) : '...'}</div></div>
        ))}
      </section>
      <p style={{ margin: 0, color: 'rgba(255,255,255,.8)', fontSize: 14 }}>Pending is money from paid bookings that are not complete yet. Available is ready to be paid to your bank account. Paid has been sent.</p>

      <SheetCard key={`a-${sheets.analysis?.price_pence}-${sheets.analysis?.fee_mode}`} kind="analysis" title="Analysis Pricing Sheet" blurb="Your price for an asynchronous clip or 3D review." sheet={sheets.analysis} onSaved={load} />
      <SheetCard key={`o-${sheets.one_to_one?.price_pence}-${sheets.one_to_one?.fee_mode}`} kind="one_to_one" title="1-to-1 Coaching Pricing Sheet" blurb="Your price for a 1-to-1 coaching session." sheet={sheets.one_to_one} onSaved={load} />
      <BankCard key={account ? account.accountNumber + account.sortCode : 'none'} account={account} onSaved={load} />
    </div>
  );
}

function SheetCard({ kind, title, blurb, sheet, onSaved }: { kind: SheetKind; title: string; blurb: string; sheet: Sheet; onSaved: () => void }) {
  const band = SUGGESTED_BANDS[kind];
  const [price, setPrice] = useState(sheet ? String(sheet.price_pence / 100) : '');
  const [mode, setMode] = useState<FeeMode>(sheet?.fee_mode ?? 'coach_100');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const n = Number(price);
  const valid = Number.isFinite(n) && n >= 10;
  // Live preview uses the typed price, or a 30 pound example before one is entered.
  const previewPence = valid ? Math.round(n * 100) : 3000;
  const b = feeBreakdown(previewPence, mode);

  async function save() {
    setBusy(true); setMsg('');
    const res = await fetch('/api/coach/pricing', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sheet: kind, price: n, fee_mode: mode }) });
    setBusy(false);
    if (!res.ok) { setMsg((await res.json().catch(() => ({}))).error ?? 'Could not save.'); return; }
    setMsg('Saved.'); onSaved();
  }

  return (
    <section style={card} aria-labelledby={`sheet-${kind}`}>
      <h2 id={`sheet-${kind}`} style={{ fontSize: 22, margin: 0 }}>{title}</h2>
      <p style={{ margin: '6px 0 16px', color: 'rgba(255,255,255,.8)', fontSize: 14 }}>{blurb}</p>
      <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600, maxWidth: 260 }}>Your price (GBP, minimum £10)
        <input inputMode="decimal" value={price} onChange={(e) => { setPrice(e.target.value); setMsg(''); }} placeholder="25.00" style={input} />
      </label>
      <p style={{ margin: '8px 0 0', fontSize: 12, color: 'rgba(255,255,255,.65)' }}>Suggested UK guide: {pounds(band.minPence)} to {pounds(band.maxPence)}. It is a guide, not a limit.</p>

      <fieldset style={{ border: 0, padding: 0, margin: '18px 0 0' }}>
        <legend style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Who pays the 5% SHIFTUP Marketplace Fee?</legend>
        <div role="radiogroup" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {FEE_MODES.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => { setMode(m); setMsg(''); }}
              style={{ minHeight: 44, padding: '0 16px', borderRadius: 999, border: `1px solid ${mode === m ? '#C6FF1A' : 'rgba(255,255,255,.25)'}`, background: mode === m ? '#C6FF1A' : 'transparent', color: mode === m ? '#0A1024' : '#fff', fontWeight: 600, cursor: 'pointer', font: 'inherit' }}>{FEE_MODE_LABEL[m]}</button>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite" style={{ marginTop: 16, padding: 14, borderRadius: 12, background: '#0A1024', display: 'grid', gap: 6, fontSize: 14 }}>
        <div style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase' }}>{valid ? 'Your price' : 'Example: a £30 booking'}</div>
        <Row l="Parent or player pays" v={pounds(b.payerPaysPence)} />
        <Row l="SHIFTUP Marketplace Fee (5%)" v={pounds(b.feePence)} />
        <Row l="You receive" v={pounds(b.coachReceivesPence)} strong />
      </div>

      <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <button type="button" onClick={save} disabled={busy || !valid} style={{ ...lime, opacity: busy || !valid ? 0.5 : 1 }}>{busy ? 'Saving' : 'Save sheet'}</button>
        {msg ? <span role="status" style={{ fontSize: 14, color: msg === 'Saved.' ? '#C6FF1A' : '#F8509A' }}>{msg}</span> : null}
      </div>
    </section>
  );
}

function Row({ l, v, strong }: { l: string; v: string; strong?: boolean }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontWeight: strong ? 800 : 500, color: strong ? '#C6FF1A' : '#fff' }}><span>{l}</span><span>{v}</span></div>;
}

function BankCard({ account, onSaved }: { account: Account; onSaved: () => void }) {
  const [editing, setEditing] = useState(!account);
  const [holder, setHolder] = useState('');
  const [sort, setSort] = useState('');
  const [acct, setAcct] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true); setMsg('');
    const res = await fetch('/api/coach/payout-account', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ holder, sortCode: sort, accountNumber: acct }) });
    setBusy(false);
    if (!res.ok) { setMsg((await res.json().catch(() => ({}))).error ?? 'Could not save.'); return; }
    setHolder(''); setSort(''); setAcct(''); setMsg('Saved. We emailed you a confirmation.'); onSaved();
  }

  return (
    <section style={card} aria-labelledby="bank-h">
      <h2 id="bank-h" style={{ fontSize: 22, margin: 0 }}>UK bank account</h2>
      <p style={{ margin: '6px 0 16px', color: 'rgba(255,255,255,.8)', fontSize: 14 }}>Where we send your Available balance. Details are encrypted and shown masked once saved. Every change is logged and emailed to you.</p>
      {account && !editing ? (
        <div style={{ display: 'grid', gap: 6 }}>
          <Row l="Account holder" v={account.holder} /><Row l="Sort code" v={account.sortCode} /><Row l="Account number" v={account.accountNumber} />
          <div style={{ marginTop: 12 }}><button type="button" onClick={() => setEditing(true)} style={{ ...lime, background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,.4)' }}>Change details</button></div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Account Holder Name<input value={holder} onChange={(e) => setHolder(e.target.value)} autoComplete="off" style={input} /></label>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Sort Code<input value={sort} onChange={(e) => setSort(e.target.value)} inputMode="numeric" placeholder="12-34-56" autoComplete="off" style={input} /></label>
          <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>Account Number (8 digits)<input value={acct} onChange={(e) => setAcct(e.target.value)} inputMode="numeric" maxLength={8} autoComplete="off" style={input} /></label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" onClick={save} disabled={busy} style={{ ...lime, opacity: busy ? 0.5 : 1 }}>{busy ? 'Saving' : 'Save bank details'}</button>
            {account ? <button type="button" onClick={() => setEditing(false)} style={{ ...lime, background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,.4)' }}>Cancel</button> : null}
          </div>
        </div>
      )}
      {msg ? <p role="status" style={{ margin: '12px 0 0', fontSize: 14, color: msg.startsWith('Saved') ? '#C6FF1A' : '#F8509A' }}>{msg}</p> : null}
    </section>
  );
}
