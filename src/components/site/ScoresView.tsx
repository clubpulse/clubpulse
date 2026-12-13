'use client';

import Link from 'next/link';
import { useState } from 'react';

const EARN = {
  players: [['Film and upload a clip', '+50 per clip'], ['Finish Academy lessons and Net Lab drills', '+40 per lesson'], ['Join Net Challenges', '+100 per challenge'], ['Keep a weekly training streak', '+75 per week'], ['Invite teammates', '+250 per friend']],
  coaches: [['Complete clip reviews on time', '+100 per review'], ['Deliver 1-to-1 and small-group sessions', '+80 per session'], ['Keep DBS and profile up to date', '+150 per renewal'], ['Refer clubs or players', '+250 per referral']],
  parents: [['Link junior accounts', '+200 per junior'], ['Stay active in Club and Parents spaces', '+20 per post'], ['Refer club families', '+250 per family']],
} as const;
const BASE = 1380;
const TIERS = [['Free', 1], ['Pro', 2], ['Elite', 3], ['Legend', 4]] as const;
const ORDER = ['Base price', 'Minus 20% club', 'Minus promo code', 'Minus Scores'];

export function ScoresView() {
  const [role, setRole] = useState<keyof typeof EARN>('players');
  return (
    <>
      <section className="su-section" style={{ marginTop: 56 }}>
        <h2 className="su-h2 su-keep">How you earn.</h2>
        <div className="su-tabs" role="tablist" style={{ marginTop: 20 }}>
          {(['players', 'coaches', 'parents'] as const).map((k) => (<button key={k} role="tab" aria-selected={role === k} className="su-tab" onClick={() => setRole(k)}>{k[0].toUpperCase() + k.slice(1)}</button>))}
        </div>
        <ul style={{ listStyle: 'none', margin: '24px 0 0', padding: 0, display: 'grid', gap: 10 }}>
          {EARN[role].map(([t, p]) => (
            <li key={t} className="su-card su-keep" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '16px 20px' }}><span>{t}</span><b style={{ color: '#C6FF1A', whiteSpace: 'nowrap' }}>{p}</b></li>
          ))}
        </ul>
        <p style={{ marginTop: 12, fontSize: 13, color: 'rgba(255,255,255,.75)' }}>Illustrative base values. Exact points are set in the app.</p>
      </section>

      <section className="su-section">
        <div className="su-eyebrow">Plan multipliers</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>What an active month earns.</h2>
        <p className="su-lede" style={{ marginTop: 12 }}>An active month: 8 clips, 12 lessons, 2 Net Challenges and a 4-week streak earns {BASE.toLocaleString('en-GB')} base Scores. Your plan multiplies it.</p>
        <div className="su-grid" style={{ marginTop: 28 }}>
          {TIERS.map(([n, m]) => (
            <div key={n} className="su-card su-keep" style={n === 'Legend' ? { borderColor: '#C6FF1A' } : undefined}>
              <b>{n}</b> <span style={{ color: '#C6FF1A', fontWeight: 800 }}>{m}x</span>
              <div style={{ fontFamily: 'var(--font-syne)', fontWeight: 800, fontSize: 32, marginTop: 8 }}>{(BASE * m).toLocaleString('en-GB')}</div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,.8)' }}>Scores a month</div>
              <div style={{ marginTop: 8, fontWeight: 700 }}>£{((BASE * m) / 500).toFixed(2)} in savings</div>
            </div>
          ))}
        </div>
        <p style={{ marginTop: 12, fontSize: 13, color: 'rgba(255,255,255,.75)' }}>Illustrative. Multipliers apply to Player plans.</p>
      </section>

      <section className="su-section">
        <h2 className="su-h2 su-keep">How redemption works.</h2>
        <div className="su-grid" style={{ marginTop: 24 }}>
          <div className="su-card"><div className="su-eyebrow su-keep">In the app</div><h3 className="su-keep" style={{ fontSize: 22, marginTop: 8 }}>Two clear views.</h3><p style={{ margin: '10px 0 0', color: 'rgba(255,255,255,.85)', lineHeight: 1.55 }}>Scores shows what you have earned and how. Redemptions shows what you can spend them on. One shared wallet across every role on your account.</p></div>
          <div className="su-card"><div className="su-eyebrow su-keep">At Square UK checkout</div><h3 className="su-keep" style={{ fontSize: 22, marginTop: 8 }}>Applied instantly.</h3><p style={{ margin: '10px 0 0', color: 'rgba(255,255,255,.85)', lineHeight: 1.55 }}>Use Scores on subscriptions, clip reviews or coaching sessions. They apply after the 20% Club saving and any promo code, and the total never goes below £0.</p></div>
        </div>
        <ol className="su-grid su-keep" style={{ listStyle: 'none', margin: '24px 0 0', padding: 0 }}>
          {ORDER.map((t, i) => (<li key={t} className="su-card" style={{ padding: '16px 20px' }}><b style={{ color: '#C6FF1A' }}>0{i + 1}</b> <span style={{ marginLeft: 8 }}>{t}</span></li>))}
        </ol>
      </section>

      <section className="su-section su-center" style={{ textAlign: 'center' }}>
        <h2 className="su-h2">Every session counts.</h2>
        <div style={{ marginTop: 24 }}><Link href="/auth/sign-up" className="su-btn lime">Start earning free</Link></div>
      </section>
    </>
  );
}
