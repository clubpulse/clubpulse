/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
// Scores. Presentation only. Earning lists and the order of working come from the existing view model (scoresVals).
// Wording follows the RC2 corrected copy: Scores are earned through eligible activities, clubs can buy funded packs,
// 100 Scores = £1 at the standard conversion rate. Money values are computed from the single standard-rate constant.
import { useState } from 'react';
import { scoresVals } from '@/components/v6/pages-logic';
import { SCORES_PER_GBP } from '@/lib/types/scores';
import { Band, Wrap, Display, Eyebrow, Lede, Btn, Reveal, Crease } from '@/components/public';
import './scores.css';

const n = (x: number) => x.toLocaleString('en-GB');
const gbp = (scores: number) => `£${(scores / SCORES_PER_GBP).toFixed(2)}`;

// An illustrative active month, using the illustrative base values on this page. Sum is 1,380 base Scores, the figure the page has always stated.
const MONTH = [['8 clips filmed', '8 x 50', 400], ['12 Academy lessons', '12 x 40', 480], ['2 Net Challenges', '2 x 100', 200], ['A 4-week training streak', '4 x 75', 300]] as const;
const BASE = MONTH.reduce((a, m) => a + m[2], 0);
const TIERS: [string, number][] = [['Free', 1], ['Pro', 2], ['Elite', 3], ['Legend', 4]];

export function ScoresPage() {
  const [s, setS] = useState<any>({ role: 'players' });
  const v: any = scoresVals(s, (p: any) => setS((o: any) => ({ ...o, ...p })));
  return (
    <>
      <Band tone="carbon" pad="none" className="sc-hero">
        <Wrap>
          <div className="sc-hero-grid">
            <div>
              <Eyebrow>SHIFTUP Scores</Eyebrow>
              <Display as="h1" size="xl">Scores for the <em>work you put in.</em></Display>
              <Lede>Players, Coaches and Parents earn Scores through eligible activities. Clubs can purchase funded Scores packs. 100 Scores = £1 at the standard conversion rate, and you can stack them with verified 20% Club savings and promo codes at Square UK checkout.</Lede>
              <div className="pub-btn-row" style={{ marginTop: 36 }}><Btn href="/auth/sign-up">Start earning free</Btn></div>
            </div>
            <div className="sc-rate">
              <b>100<br /><em>=</em> £1</b>
              <p>Standard conversion rate, subject to the redemption rules at checkout.</p>
            </div>
          </div>
        </Wrap>
        <Wrap><Crease className="" stroke="rgba(245,244,239,.28)" /></Wrap>
      </Band>

      <Band tone="ivory">
        <Wrap>
          <div className="sc-split">
            <div>
              <Eyebrow>How you earn</Eyebrow>
              <Display size="h2">Every session goes on the scorecard.</Display>
              <p className="pub-caption" style={{ marginTop: 20 }}>Illustrative base values. Exact points are set in the app.</p>
            </div>
            <div>
              <div className="sc-roles" role="tablist" aria-label="Earn as">
                {v.roleTabs.map((t: any) => (<button key={t.label} role="tab" aria-selected={t.sel} onClick={t.go}>{t.label}</button>))}
              </div>
              <table className="sc-card">
                <caption>Ways to earn Scores, illustrative base values</caption>
                <thead><tr><th scope="col">Activity</th><th scope="col" className="n">Points</th></tr></thead>
                <tbody>{v.earn.map((e: any) => (<tr key={e.t}><th scope="row">{e.t}</th><td className="n">{e.pts}</td></tr>))}</tbody>
              </table>
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="carbon">
        <Wrap>
          <div className="sc-split">
            <div>
              <Eyebrow>Plan multipliers</Eyebrow>
              <Display size="h2">What an active month earns.</Display>
              <Lede style={{ marginTop: 20 }}>{v.monthNote}</Lede>
              <table className="sc-card" style={{ marginTop: 36 }}>
                <caption>An illustrative active month</caption>
                <thead><tr><th scope="col">Month</th><th scope="col" className="sub">Working</th><th scope="col" className="n">Scores</th></tr></thead>
                <tbody>{MONTH.map(([t, w, x]) => (<tr key={t}><th scope="row">{t}</th><td className="sub">{w}</td><td className="n">{n(x)}</td></tr>))}</tbody>
                <tfoot><tr><th scope="row" colSpan={2}>Base total</th><td className="n">{n(BASE)}</td></tr></tfoot>
              </table>
              <p className="pub-caption">Illustrative. Multipliers apply to Player plans.</p>
            </div>
            <Reveal>
              <ul className="sc-bars">
                {TIERS.map(([name, m]) => (
                  <li key={name}>
                    <span className="nm">{name}<small>{m}x</small></span>
                    <span className="val">{n(BASE * m)}</span>
                    <span className="bar" aria-hidden="true"><i style={{ width: `${(m / 4) * 100}%` }} /></span>
                    <span className="worth">Scores a month, worth {gbp(BASE * m)} at the standard rate</span>
                  </li>
                ))}
              </ul>
              <p className="pub-caption">Illustrative month on each Player plan. Bar length shows the multiplier.</p>
            </Reveal>
          </div>
        </Wrap>
      </Band>

      <Band tone="forest">
        <Wrap>
          <Display size="h2" style={{ marginBottom: 'clamp(32px,5vw,64px)' }}>How redemption works.</Display>
          <div className="sc-ways">
            <div>
              <Eyebrow>In the app</Eyebrow>
              <h3>Two clear views.</h3>
              <div className="pub-prose"><p>Scores shows what you have earned and how. Redemptions shows what you can spend them on. One shared wallet across every role on your account.</p></div>
            </div>
            <div>
              <Eyebrow>At Square UK checkout</Eyebrow>
              <h3>Applied instantly.</h3>
              <div className="pub-prose"><p>Use Scores on subscriptions, clip reviews or coaching sessions. They apply after the 20% Club saving and any promo code, and the total never goes below £0.</p></div>
              <ol className="sc-order">{v.order.map((o: any) => (<li key={o.n}><b>{o.n}</b><span>{o.t}</span></li>))}</ol>
            </div>
          </div>
        </Wrap>
      </Band>

      <Band tone="lime">
        <Wrap>
          <Display size="l">Every session <em>counts.</em></Display>
          <div className="pub-btn-row" style={{ marginTop: 32 }}><Btn href="/auth/sign-up">Start earning free</Btn></div>
        </Wrap>
      </Band>
    </>
  );
}
