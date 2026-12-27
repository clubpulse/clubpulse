/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-explicit-any */
// @ts-nocheck
/* MAINTENANCE: this file began as generated output (dc2tsx.py from SHIFTUP Scores.dc.html). The generator and the .dc.html source are not in this repository, and the committed file has since been edited by hand (V7 phase 1 onwards). Treat it as the maintained source and edit it directly. Do not regenerate it from an external copy of the design without a reviewed diff: that would overwrite the V7 copy and layout. See docs/design-v7/HOMEPAGE_AUDIT.md. */
import { Fragment } from 'react';
import Link from 'next/link';
import { css } from './css';
import { rov, tabKeys } from './tab-keys';

export function RenderScores(v: any, C: any) {
  const { earn, monthNote, order, roleTabs, tiers } = v;
  return (
    <>
      <C.SiteNav current="scores" />
      <main id="main">
      <header style={css(`padding:clamp(140px,14vw,200px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) clamp(64px,7vw,112px);display:flex;flex-direction:column;gap:18px`)}>
        <span data-hx="eyebrow" style={css(`align-self:flex-start;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
          SHIFTUP Scores
        </span>
        <h1 data-hx="title" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(48px,6.4vw,112px);line-height:1;letter-spacing:-.02em;max-width:16ch`)}>
          Turn every session into real savings.
        </h1>
        <p data-hx="sub" style={css(`margin:0;font-size:17px;line-height:1.55;color:rgba(255,255,255,.85);max-width:56ch`)}>
          Players, Coaches and Parents earn Scores through everyday cricket activity, and you can stack them with verified 20% Club savings and promo codes at Square UK checkout.
        </p>
      </header>
      <section style={css(`padding:0 max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) clamp(80px,9vw,140px)`)}>
        <div style={css(`display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:20px`)}>
          <h2 data-rv="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(36px,4.4vw,72px);line-height:1;letter-spacing:-.02em`)}>
            How you earn.
          </h2>
          <p style={css(`flex-basis:100%;margin:0;font-size:14px;line-height:1.55;color:rgba(255,255,255,.78);max-width:62ch`)}>
            Amounts shown are examples and can change. Your current earning amounts are shown in the app.
          </p>
          <div role="tablist" onKeyDown={tabKeys} aria-label="Earn as" style={css(`display:inline-flex;padding:4px;border-radius:999px;background:#121A36;border:1px solid rgba(255,255,255,.12)`)}>
            {roleTabs.map((t, __i) => (
              <Fragment key={__i}>
                <button role="tab" aria-selected={t.sel} tabIndex={rov(t.sel)} onClick={t.go} style={css(`cursor:pointer;min-width:100px;min-height:44px;padding:0 18px;border-radius:999px;border:0;background:${t.bg};color:${t.fg};font-size:14px;font-weight:700;transition:background .3s cubic-bezier(.16,1,.3,1),color .3s cubic-bezier(.16,1,.3,1)`)}>
                  {t.label}
                </button>
              </Fragment>
            ))}
          </div>
        </div>
        <div style={css(`margin-top:28px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px`)}>
          {earn.map((e, __i) => (
            <Fragment key={__i}>
              <div className="v6hv0" style={css(`display:flex;flex-direction:column;gap:10px;padding:20px;border-radius:20px;background:#121A36;border:1px solid rgba(255,255,255,.12);transition:transform .3s cubic-bezier(.16,1,.3,1)`)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#C6FF1A" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={e.d} />
                </svg>
                <span style={css(`font-size:16px;font-weight:700;line-height:1.3`)}>
                  {e.t}
                </span>
                <span style={css(`margin-top:auto;font-size:13px;font-weight:700;color:#C6FF1A;font-variant-numeric:tabular-nums`)}>
                  {e.pts}
                </span>
              </div>
            </Fragment>
          ))}
        </div>
        <p style={css(`margin:14px 0 0;font-size:13px;color:rgba(255,255,255,.75)`)}>
          Illustrative base values. Exact points are set in the app.
        </p>
      </section>
      <section style={css(`background:#F0E2BE;color:#0A1024;padding:clamp(72px,8vw,140px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2))`)}>
        <span style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase`)}>
          Plan multipliers
        </span>
        <h2 data-rv="" style={css(`margin:12px 0 0;font-family:var(--font-display);font-weight:800;font-size:clamp(36px,4.4vw,72px);line-height:1;letter-spacing:-.02em`)}>
          What an active month earns.
        </h2>
        <p style={css(`margin:16px 0 0;font-size:16px;line-height:1.55;max-width:60ch`)}>
          {monthNote}
        </p>
        <div style={css(`margin-top:clamp(28px,3.4vw,48px);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:clamp(12px,1.0416666667vw,24px)`)}>
          {tiers.map((tr, __i) => (
            <Fragment key={__i}>
              <div className="v6hv0" data-rv="" style={css(`display:flex;flex-direction:column;gap:12px;padding:24px;border-radius:20px;background:${tr.bg};color:${tr.fg};border:1px solid ${tr.border};transition:transform .3s cubic-bezier(.16,1,.3,1)`)}>
                <div style={css(`display:flex;justify-content:space-between;align-items:center;gap:8px`)}>
                  <span style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase`)}>
                    {tr.name}
                  </span>
                  <span style={css(`padding:4px 10px;border-radius:999px;background:${tr.chipBg};color:${tr.chipFg};font-size:13px;font-weight:800`)}>
                    {tr.mult}
                  </span>
                </div>
                <span style={css(`font-family:var(--font-display);font-weight:800;font-size:clamp(32px,2.8vw,44px);line-height:1;font-variant-numeric:tabular-nums`)}>
                  {tr.scores}
                </span>
                <span style={css(`font-size:14px;color:${tr.muted}`)}>
                  Scores a month
                </span>
              </div>
            </Fragment>
          ))}
        </div>
        <p style={css(`margin:16px 0 0;font-size:13px;line-height:1.5;color:rgba(10,16,36,.8)`)}>
          Illustrative. Multipliers apply to Player plans.
        </p>
      </section>
      <section style={css(`padding:clamp(80px,9vw,140px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2))`)}>
        <h2 data-rv="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(36px,4.4vw,72px);line-height:1;letter-spacing:-.02em`)}>
          How redemption works.
        </h2>
        <div style={css(`margin-top:clamp(28px,3.4vw,48px);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:clamp(12px,1.0416666667vw,24px)`)}>
          <div data-rv="" style={css(`display:flex;flex-direction:column;gap:14px;padding:clamp(24px,2.2vw,36px);border-radius:20px;background:#121A36;border:1px solid rgba(255,255,255,.12)`)}>
            <span style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;color:#C6FF1A`)}>
              IN THE APP
            </span>
            <h3 style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:26px;line-height:1.1`)}>
              Two clear views.
            </h3>
            <p style={css(`margin:0;font-size:15px;line-height:1.55;color:rgba(255,255,255,.85)`)}>
              Scores shows what you have earned and how. Redemptions shows what you can spend them on. One shared wallet across every role on your account.
            </p>
          </div>
          <div data-rv="" style={css(`display:flex;flex-direction:column;gap:14px;padding:clamp(24px,2.2vw,36px);border-radius:20px;background:#121A36;border:1px solid rgba(255,255,255,.12)`)}>
            <span style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;color:#C6FF1A`)}>
              AT SQUARE UK CHECKOUT
            </span>
            <h3 style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:26px;line-height:1.1`)}>
              Applied instantly.
            </h3>
            <p style={css(`margin:0;font-size:15px;line-height:1.55;color:rgba(255,255,255,.85)`)}>
              Use Scores on subscriptions, clip reviews or coaching sessions. They apply after the 20% Club saving and any promo code, and the total never goes below £0.
            </p>
            <ol style={css(`margin:4px 0 0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px`)}>
              {order.map((o, __i) => (
                <Fragment key={__i}>
                  <li style={css(`display:flex;flex-direction:column;gap:4px;padding:10px;border-radius:12px;background:#0A1024`)}>
                    <span style={css(`font-size:12px;font-weight:800;color:#C6FF1A`)}>
                      {o.n}
                    </span>
                    <span style={css(`font-size:13px;font-weight:600;line-height:1.3`)}>
                      {o.t}
                    </span>
                  </li>
                </Fragment>
              ))}
            </ol>
          </div>
        </div>
      </section>
      <section style={css(`padding:clamp(64px,7vw,120px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));border-top:1px solid rgba(255,255,255,.12);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:24px`)}>
        <h2 data-rv="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(40px,5vw,88px);line-height:1;letter-spacing:-.02em;max-width:14ch`)}>
          Every session counts.
        </h2>
        <Link className="v6hv0" href="/auth/sign-up" style={css(`display:inline-flex;align-items:center;gap:12px;min-height:56px;padding:0 32px;border-radius:999px;background:#C6FF1A;color:#0A1024;font-family:var(--font-display);font-weight:800;font-size:17px;transition:transform .3s cubic-bezier(.16,1,.3,1)`)}>
          Start earning free
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17L17 7M8 7h9v9" />
          </svg>
        </Link>
      </section>
      </main>
      <C.SiteFooter  />
    </>
  );
}
