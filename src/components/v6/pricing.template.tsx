/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-explicit-any */
// @ts-nocheck
/* MAINTENANCE: this file began as generated output (dc2tsx.py from SHIFTUP Pricing.dc.html). The generator and the .dc.html source are not in this repository, and the committed file has since been edited by hand (V7 phase 1 onwards). Treat it as the maintained source and edit it directly. Do not regenerate it from an external copy of the design without a reviewed diff: that would overwrite the V7 copy and layout. See docs/design-v7/HOMEPAGE_AUDIT.md. */
import { Fragment } from 'react';
import Link from 'next/link';
import { css } from './css';
import { rov, tabKeys } from './tab-keys';

export function RenderPricing(v: any, C: any) {
  const { openClub, clubFeatures, clubHref, clubNoteVis, clubStr, foot, isClubs, isIndividuals, knobBg, knobX, plans, roleTabs, showClub, toggleClub, topTabs, trackBg } = v;
  return (
    <>
      <C.SiteNav current="pricing" />
      <main style={css(`padding:clamp(140px,14vw,200px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) clamp(80px,9vw,140px)`)}>
        <div style={css(`display:flex;flex-direction:column;gap:16px;max-width:760px`)}>
          <span data-hx="eyebrow" style={css(`align-self:flex-start;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
            Pricing
          </span>
          <h1 data-hx="title" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(48px,6.4vw,112px);line-height:1;letter-spacing:-.02em`)}>
            Start at £0.
          </h1>
          <p data-hx="sub" style={css(`margin:0;font-size:17px;line-height:1.55;color:rgba(255,255,255,.85);max-width:52ch`)}>
            Free to start. Paid month on month, cancel anytime. Paid upgrades are taken securely on the web through Square.
          </p>
        </div>
        <div role="tablist" onKeyDown={tabKeys} aria-label="Plan type" style={css(`margin-top:clamp(32px,4vw,56px);display:flex;gap:28px;border-bottom:1px solid rgba(255,255,255,.12)`)}>
          {topTabs.map((tt, __i) => (
            <Fragment key={__i}>
              <button role="tab" aria-selected={tt.sel} tabIndex={rov(tt.sel)} onClick={tt.go} style={css(`cursor:pointer;margin-bottom:-1px;min-height:52px;padding:0 2px;border:0;border-bottom:2px solid ${tt.line};background:transparent;color:${tt.fg};font-family:var(--font-display);font-size:20px;font-weight:800;transition:color .3s cubic-bezier(.16,1,.3,1),border-color .3s cubic-bezier(.16,1,.3,1)`)}>
                {tt.label}
              </button>
            </Fragment>
          ))}
        </div>
        {isClubs ? (
          <>
          <section style={css(`margin-top:28px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:clamp(12px,1.0416666667vw,24px);align-items:stretch`)}>
            <div style={css(`display:flex;flex-direction:column;gap:18px;padding:clamp(24px,2.2vw,40px);border-radius:20px;background:#F0E2BE;color:#0A1024`)}>
              <div style={css(`display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap`)}>
                <span style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase`)}>
                  SHIFTUP Club Plans
                </span>
                <span style={css(`padding:4px 10px;border-radius:10px;background:#0A1024;color:#F0E2BE;font-size:12px;font-weight:700;letter-spacing:.06em`)}>
                  COMING SOON
                </span>
              </div>
              <div style={css(`display:flex;align-items:baseline;gap:8px;flex-wrap:wrap`)}>
                <span style={css(`font-size:15px;font-weight:600`)}>
                  From
                </span>
                <span style={css(`font-family:var(--font-display);font-weight:800;font-size:clamp(36px,3.4vw,56px);line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums`)}>
                  £29.99
                </span>
                <span style={css(`font-size:15px;font-weight:600`)}>
                  /mo
                </span>
              </div>
              <p style={css(`margin:0;font-size:16px;line-height:1.55;max-width:44ch`)}>
                For clubs and academies bringing SHIFTUP to every squad.
              </p>
              <button type="button" onClick={openClub} style={css(`margin-top:auto;align-self:flex-start;display:inline-flex;align-items:center;gap:10px;min-height:52px;padding:0 26px;border-radius:999px;background:#0A1024;color:#FFFFFF;font-size:15px;font-weight:700`)}>
                Register club interest
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 17L17 7M8 7h9v9" />
                </svg>
              </button>
            </div>
            <ul style={css(`list-style:none;margin:0;padding:clamp(24px,2.2vw,40px);border-radius:20px;background:#121A36;border:1px solid rgba(255,255,255,.12);display:flex;flex-direction:column`)}>
              {clubFeatures.map((cf, __i) => (
                <Fragment key={__i}>
                  <li style={css(`display:flex;gap:14px;align-items:flex-start;padding:16px 0;border-top:1px solid ${cf.line}`)}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C6FF1A" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`flex:none;margin-top:2px`)}>
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                    <span>
                      <span style={css(`display:block;font-size:16px;font-weight:700`)}>
                        {cf.t}
                      </span>
                      <span style={css(`display:block;margin-top:4px;font-size:14px;line-height:1.5;color:rgba(255,255,255,.8)`)}>
                        {cf.b}
                      </span>
                    </span>
                  </li>
                </Fragment>
              ))}
            </ul>
          </section>
          </>
        ) : null}
        {isIndividuals ? (
          <>
          <div style={css(`margin-top:24px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px`)}>
            <div role="tablist" onKeyDown={tabKeys} aria-label="Pricing for" style={css(`display:inline-flex;padding:4px;border-radius:999px;background:#121A36;border:1px solid rgba(255,255,255,.12)`)}>
              {roleTabs.map((t, __i) => (
                <Fragment key={__i}>
                  <button role="tab" aria-selected={t.sel} tabIndex={rov(t.sel)} onClick={t.go} style={css(`cursor:pointer;min-width:104px;min-height:44px;padding:0 18px;border-radius:999px;border:0;background:${t.bg};color:${t.fg};font-size:14px;font-weight:700;transition:background .3s cubic-bezier(.16,1,.3,1),color .3s cubic-bezier(.16,1,.3,1)`)}>
                    {t.label}
                  </button>
                </Fragment>
              ))}
            </div>
            {showClub ? (
              <>
              <button role="switch" aria-checked={clubStr} onClick={toggleClub} style={css(`cursor:pointer;display:inline-flex;align-items:center;gap:12px;min-height:44px;padding:0 16px 0 8px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#FFFFFF;font-size:14px;font-weight:600`)}>
                <span style={css(`position:relative;flex:none;width:44px;height:26px;border-radius:999px;background:${trackBg};transition:background .3s cubic-bezier(.16,1,.3,1)`)}>
                  <span style={css(`position:absolute;top:3px;left:${knobX};width:20px;height:20px;border-radius:50%;background:${knobBg};transition:left .3s cubic-bezier(.16,1,.3,1)`)}></span>
                </span>
                My club is on a SHIFTUP Club plan
              </button>
              </>
            ) : null}
          </div>
          <p style={css(`margin:14px 0 0;min-height:42px;font-size:13px;line-height:1.6;color:rgba(255,255,255,.78);max-width:90ch;visibility:${clubNoteVis}`)}>
            Preview calculator. The 20% club saving is verified at sign-up through your club invite link, club code or club admin approval, and ends automatically if the club plan ends or you leave the club. It stacks with promo codes and Scores in this order: base price, minus 20% club, minus promo code, minus Scores, never below £0.
          </p>
          <div style={css(`display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:clamp(12px,1.0416666667vw,24px);margin-top:24px;align-items:stretch`)}>
            {plans.map((pl, __i) => (
              <Fragment key={__i}>
                <div className="v6hv0" data-rv="" style={css(`position:relative;display:flex;flex-direction:column;gap:18px;padding:clamp(22px,1.9vw,32px);border-radius:20px;transition:transform .3s cubic-bezier(.16,1,.3,1);border:${pl.border};background:${pl.bg};color:${pl.fg};box-shadow:${pl.shadow};overflow:hidden;min-width:0`)}>
                  <span style={css(`position:absolute;left:0;right:0;top:0;height:3px;background:${pl.bar}`)}></span>
                  <div style={css(`display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:28px;flex-wrap:wrap`)}>
                    <span style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${pl.label}`)}>
                      {pl.name}
                    </span>
                    {pl.hasChip ? (
                      <>
                      <span style={css(`display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:10px;background:${pl.chipBg};color:${pl.chipFg};font-size:12px;font-weight:700;letter-spacing:.06em;white-space:nowrap`)}>
                        {pl.chip}
                      </span>
                      </>
                    ) : null}
                  </div>
                  <div style={css(`display:flex;flex-direction:column;gap:6px;min-height:62px`)}>
                    <div style={css(`display:flex;align-items:baseline;gap:6px;white-space:nowrap`)}>
                      <span style={css(`font-family:var(--font-display);font-weight:800;font-size:clamp(30px,2.6vw,42px);line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums`)}>
                        {pl.shown}
                      </span>
                      <span style={css(`font-size:15px;color:${pl.muted}`)}>
                        {pl.per}
                      </span>
                    </div>
                    <span style={css(`font-size:13px;font-weight:600;color:${pl.muted};visibility:${pl.wasVis}`)}>
                      {"Was "}
                      {pl.price}
                      {" · 20% club member saving"}
                    </span>
                  </div>
                  <p style={css(`margin:0;font-size:15px;line-height:1.5;color:${pl.muted}`)}>
                    {pl.desc}
                  </p>
                  <ul style={css(`list-style:none;margin:0;padding:0;display:flex;flex-direction:column;flex:1`)}>
                    {pl.features.map((f, __i) => (
                      <Fragment key={__i}>
                        <li style={css(`display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid ${pl.line};font-size:14px;line-height:1.45`)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={pl.check} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`flex:none;margin-top:2px`)}>
                            <path d="M5 12l5 5 9-10" />
                          </svg>
                          {f}
                        </li>
                      </Fragment>
                    ))}
                  </ul>
                  <C.A href={pl.href} style={css(`margin-top:auto;display:flex;justify-content:center;align-items:center;min-height:48px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;text-align:center;background:${pl.btnBg};color:${pl.btnFg};border:1px solid ${pl.btnBorder}`)}>
                    {pl.cta}
                  </C.A>
                </div>
              </Fragment>
            ))}
          </div>
          <ul style={css(`list-style:none;margin:24px 0 0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:14px;line-height:1.5;color:rgba(255,255,255,.8)`)}>
            {foot.map((ft, __i) => (
              <Fragment key={__i}>
                <li style={css(`display:flex;gap:10px`)}>
                  <span aria-hidden="true" style={css(`flex:none;width:6px;height:6px;margin-top:8px;border-radius:50%;background:#C6FF1A`)}></span>
                  {ft}
                </li>
              </Fragment>
            ))}
            <li style={css(`display:flex;gap:10px`)}>
              <span aria-hidden="true" style={css(`flex:none;width:6px;height:6px;margin-top:8px;border-radius:50%;background:#C6FF1A`)}></span>
              <span>
                {"Earn Scores as you train, coach or support. "}
                <Link href="/scores" style={css(`color:#C6FF1A;text-decoration:underline;text-underline-offset:4px`)}>
                  How Scores work
                </Link>
              </span>
            </li>
            <li style={css(`display:flex;gap:10px`)}>
              <span aria-hidden="true" style={css(`flex:none;width:6px;height:6px;margin-top:8px;border-radius:50%;background:#C6FF1A`)}></span>
              Sign up free in the app or on the web. Paid upgrades are taken on the web through Square (UK).
            </li>
          </ul>
          </>
        ) : null}
      </main>
      <C.SiteFooter  />
    </>
  );
}
