/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/* eslint-disable */
/* MAINTENANCE: this file began as generated output (dc2tsx.py from SHIFTUP Website v6.dc.html). The generator and the .dc.html source are not in this repository, and the committed file has since been edited by hand (V7 phase 1 onwards). Treat it as the maintained source and edit it directly. Do not regenerate it from an external copy of the design without a reviewed diff: that would overwrite the V7 copy and layout. See docs/design-v7/HOMEPAGE_AUDIT.md. */
import { Fragment } from 'react';
import Link from 'next/link';
import { css } from './css';
import { rov, tabKeys } from './tab-keys';

export function renderHome(v: any, C: any) {
  const { appTabs, cardCols, cards, col5, col7, ctaCol, ctaJustify, heroCtaAlign, heroCtaCol, heroH1Max, heroPCol, heroPadTop, isPlayer, loaderCols, marquee, mobile, notMobile, phoneTabCount, phoneTabs, phoneZoom, pillJustify, pillW, pillars, redIndent, redMax, roadmap, roleHref, roleLinkLabel, roleO, roleT, roles, screens, steps } = v;
  return (
    <>
      <div data-su-root="" style={css(`position:fixed;inset:0;background:var(--su-ink)`)}>
        <div id="loader" style={css(`position:fixed;inset:0;z-index:200;background:var(--su-ink);display:flex;align-items:center;overflow:hidden;pointer-events:none`)}>
          <button data-skip="" style={css(`position:absolute;right:max(20px,2vw);bottom:max(20px,2vw);z-index:2;pointer-events:auto;cursor:pointer;min-height:44px;padding:0 6px;background:transparent;border:0;color:rgba(255,255,255,.8);font-family:var(--font-body);font-size:12px;font-weight:600;letter-spacing:.08em`)}>
            Skip intro
          </button>
          {loaderCols.map((col, __i) => (
            <Fragment key={__i}>
              <div data-lcol="" style={css(`width:20vw;display:flex;flex-direction:column;justify-content:center`)}>
                {col.items.map((it, __i) => (
                  <Fragment key={__i}>
                    {it.center ? (
                      <>
                      <div data-litem="" data-lcenter="" style={css(`position:relative;font-family:var(--font-display);font-weight:800;font-size:3.6vw;line-height:1.1;letter-spacing:-.02em;white-space:nowrap;opacity:0;color:var(--su-lime)`)}>
                        <span data-lchars="" style={css(`display:inline-block;color:var(--su-white)`)}>
                          Grassroots
                        </span>
                      </div>
                      </>
                    ) : null}
                    {it.plain ? (
                      <>
                      <div data-litem="" style={css(`position:relative;font-family:var(--font-display);font-weight:800;font-size:3.6vw;line-height:1.1;letter-spacing:-.02em;white-space:nowrap;opacity:0`)}>
                        <span className="e-line" style={css(`display:block;overflow:hidden`)}>
                          <span className="line-inner" style={css(`display:inline-block`)}>
                            {it.word}
                          </span>
                        </span>
                      </div>
                      </>
                    ) : null}
                  </Fragment>
                ))}
              </div>
            </Fragment>
          ))}
        </div>
        <C.SiteNav onHome={true} />
        {mobile ? (
          <>
          <nav aria-label="Quick start"><Link href="/auth/sign-up" data-sticky-cta="" style={css(`position:fixed;left:50%;bottom:max(16px,calc(env(safe-area-inset-bottom) + 8px));z-index:55;transform:translate(-50%,140%);transition:transform .5s cubic-bezier(.16,1,.3,1);display:inline-flex;align-items:center;gap:10px;min-height:52px;padding:0 24px;border-radius:999px;background:rgba(10,16,36,.72);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid var(--hairline-dark);color:var(--su-lime);font-size:13px;font-weight:600;letter-spacing:.08em;white-space:nowrap`)}>
            Start for free
          </Link></nav>
          </>
        ) : null}
        <div data-scrollbar="" aria-hidden="true" style={css(`position:fixed;top:0;right:0;width:12px;height:100vh;z-index:60;display:flex;justify-content:flex-end`)}>
          <div data-scrollthumb="" style={css(`width:6px;height:80px;margin-right:3px;border-radius:6px;background:rgba(255,255,255,.7);opacity:0`)}></div>
        </div>
        <div id="scroll-container" style={css(`position:absolute;inset:0;overflow-y:auto;scrollbar-width:none`)}>
          <main id="main">
          <section id="top" data-hero="" data-screen-label="Hero" style={css(`position:relative;height:200vh;--hero-fs:clamp(40px,min(7.8125vw,12vh),240px);--hero-pad:max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));--hero-k:5.6`)}>
            <div style={css(`position:sticky;top:0;height:100vh;overflow:hidden`)}>
              {notMobile ? (
                <>
                <div id="gl" data-a-o="" aria-hidden="true" style={css(`position:absolute;top:max(132px,15vh);bottom:max(40px,8vh);right:max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));width:max(0px,min(42vw,62vh,calc(100vw - 2 * var(--hero-pad) - var(--hero-k) * var(--hero-fs) - 2.5vw)));pointer-events:none;display:flex;align-items:center;justify-content:flex-end`)}>
                  <img data-hero-symbol="" src="/brand/symbol_colour-on-dark.svg" alt="" style={css(`width:100%;height:auto;max-height:100%;display:block;will-change:transform`)} />
                </div>
                </>
              ) : null}
              <div style={css(`position:relative;height:100%;display:flex;flex-direction:column;justify-content:safe flex-end;padding:${heroPadTop} max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) clamp(24px,min(5.2vw,6vh),100px)`)}>
                {mobile ? (
                  <>
                  <div id="gl" data-a-o="" aria-hidden="true" style={css(`flex:none;align-self:flex-end;width:min(44vw,26vh);margin-bottom:auto;pointer-events:none`)}>
                    <img data-hero-symbol="" src="/brand/symbol_colour-on-dark.svg" alt="" style={css(`width:100%;height:auto;display:block;will-change:transform`)} />
                  </div>
                  </>
                ) : null}
                <span style={css(`flex:none;display:inline-block;overflow:hidden;align-self:flex-start;margin-bottom:clamp(12px,2.5vh,24px)`)}>
                  <span data-a-t="" style={css(`display:inline-flex;align-items:center;gap:10px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                    <span style={css(`width:8px;height:8px;border-radius:50%;background:var(--su-lime)`)}></span>
                    From Grassroots to Greatness
                  </span>
                </span>
                <h1 data-a-h="" style={css(`flex:none;margin:0;font-family:var(--font-display);font-weight:800;font-size:var(--hero-fs);line-height:1;letter-spacing:-.02em;white-space:nowrap`)}>
                  {"Greatness"}
                  <br />
                  {"starts "}
                  <em style={css(`font-family:var(--font-body);font-weight:500;letter-spacing:-.05em;color:var(--su-lime)`)}>
                    here.
                  </em>
                </h1>
                <div data-a-l="" style={css(`flex:none;height:1px;background:var(--hairline-dark);margin-top:clamp(20px,min(3vw,4vh),56px)`)}></div>
                <div style={css(`flex:none;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px clamp(16px,1.0416666667vw,40px);padding-top:clamp(20px,1.6vw,32px);align-items:end`)}>
                  <div data-a-p="" data-indent="0px" style={css(`grid-column:${heroPCol};display:flex;flex-direction:column;gap:12px;max-width:${redMax}`)}>
                    <p style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(24px,2.4vw,40px);line-height:1.05;letter-spacing:.01em;text-transform:uppercase`)}>
                      Built for every level of cricket.
                    </p>
                    <p style={css(`margin:0;font-size:max(15px,.9375vw);line-height:1.55;color:rgba(255,255,255,.88);text-wrap:pretty`)}>
                      Analyse your technique, follow structured training programmes and track your development throughout the season.
                    </p>
                  </div>
                  <div style={css(`grid-column:${heroCtaCol};display:flex;flex-direction:column;gap:16px;align-items:${heroCtaAlign}`)}>
                    <span style={css(`display:inline-block;overflow:hidden;padding:4px`)}>
                      <span data-a-t="" style={css(`display:inline-block`)}>
                        <Link href="/auth/sign-up" data-pill="" style={css(`display:inline-flex;align-items:center;justify-content:center;gap:14px;padding:16px 16px 16px 30px;border-radius:999px;background:var(--su-lime);color:var(--su-ink);font-family:var(--font-display);font-weight:800;font-size:17px;letter-spacing:-.01em;min-height:52px;transition:background .3s cubic-bezier(.16,1,.3,1),transform .15s cubic-bezier(.16,1,.3,1)`)}>
                          Start for free
                          <span style={css(`position:relative;flex:none;width:32px;height:32px;border-radius:50%;background:var(--su-ink);color:var(--su-lime);overflow:hidden`)}>
                            <span data-pill-a="" style={css(`position:absolute;inset:0;display:grid;place-items:center;transition:transform .3s cubic-bezier(.16,1,.3,1)`)}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M7 17L17 7M8 7h9v9" />
                              </svg>
                            </span>
                            <span data-pill-b="" style={css(`position:absolute;inset:0;display:grid;place-items:center;transform:translate(-100%,100%);transition:transform .3s cubic-bezier(.16,1,.3,1)`)}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M7 17L17 7M8 7h9v9" />
                              </svg>
                            </span>
                          </span>
                        </Link>
                      </span>
                    </span>
                    <span style={css(`display:inline-block;overflow:hidden`)}>
                      <span data-a-t="" style={css(`display:flex;flex-wrap:wrap;align-items:center;justify-content:${heroCtaAlign};gap:6px 18px;font-size:12px;font-weight:600;letter-spacing:.02em;color:rgba(255,255,255,.75)`)}>
                        <Link href="#how" data-explore="" style={css(`display:inline-flex;align-items:center;gap:6px;min-height:44px;color:var(--su-white);font-weight:600;border-bottom:1px solid rgba(255,255,255,.5)`)}>
                          Explore ShiftUp
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 5v14M6 13l6 6 6-6" />
                          </svg>
                        </Link>
                        <span>
                          Free to start.
                        </span>
                        <Link href="/pricing?tab=clubs" style={css(`display:inline-flex;align-items:center;gap:6px;min-height:44px;color:rgba(255,255,255,.9);border-bottom:1px solid rgba(255,255,255,.3)`)}>
                          Club plans
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M7 17L17 7M8 7h9v9" />
                          </svg>
                        </Link>
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section id="how" data-screen-label="How it works" style={css(`position:relative;z-index:3;margin-top:-100vh;background:var(--su-ink);padding-top:15.625vw`)}>
            <div data-in-view="0.7" style={css(`padding:0 max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2))`)}>
              <div data-a-l="" style={css(`height:1px;background:var(--hairline-dark)`)}></div>
              <div style={css(`display:flex;flex-direction:column;align-items:flex-start;gap:24px;padding-top:24px`)}>
                <span style={css(`display:inline-block;overflow:hidden;align-self:start`)}>
                  <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                    01 · How it works
                  </span>
                </span>
                <div style={css(`display:flex;flex-direction:column;gap:32px`)}>
                  <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(42px,7.8125vw,120px);line-height:1;letter-spacing:-.02em`)}>
                    Make your net sessions more productive.
                  </h2>
                  <p data-a-p="" data-indent={redIndent} style={css(`margin:0;font-size:max(14px,.9375vw);line-height:1.5;text-indent:${redIndent};color:rgba(255,255,255,.85);max-width:${redMax}`)}>
                    A simple four-stage cycle you can repeat through the season, from your first clip to your next training session.
                  </p>
                </div>
              </div>
            </div>
            <div data-section-scale="" data-in-view="0.8" style={css(`margin:clamp(48px,6vw,120px) .62vw 0;border-radius:12px;background:var(--su-ivory);color:var(--su-ink);padding:clamp(32px,5.2vw,120px) clamp(20px,4.2vw,100px)`)}>
              <div style={css(`display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:0 clamp(24px,1.0416666667vw,40px)`)}>
                {steps.map((s, __i) => (
                  <Fragment key={__i}>
                    <div style={css(`display:flex;flex-direction:column;gap:16px;padding:24px 0 40px`)}>
                      <div data-a-l="" style={css(`height:1px;background:var(--hairline-light)`)}></div>
                      <span style={css(`display:inline-block;overflow:hidden`)}>
                        <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.02em;color:var(--su-ink)`)}>
                          {s.n}
                        </span>
                      </span>
                      <span style={css(`display:inline-block;overflow:hidden`)}>
                        <span data-a-t="" style={css(`display:inline-block;font-family:var(--font-display);font-weight:800;font-size:clamp(32px,2.9vw,56px);line-height:1;letter-spacing:-.02em`)}>
                          {s.title}
                        </span>
                      </span>
                      <p data-a-o="" style={css(`margin:0;font-size:16px;line-height:1.5;color:var(--text-on-light-muted)`)}>
                        {s.body}
                      </p>
                    </div>
                  </Fragment>
                ))}
              </div>
            </div>
          </section>
          <section data-hscroll="" data-screen-label="Pillars track" style={css(`position:relative;z-index:3;background:var(--su-ink)`)}>
            <div data-hscroll-sticky="" style={css(`position:sticky;top:0;height:100vh;overflow:hidden;display:flex;align-items:center`)}>
              <div data-hscroll-track="" style={css(`display:flex;flex-wrap:nowrap;align-items:center;gap:6vw;padding:0 max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));width:max-content`)}>
                <h2 data-hchars="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(64px,12vw,320px);line-height:1;letter-spacing:-.02em;white-space:nowrap`)}>
                  Four pillars of player development.
                </h2>
                {pillars.map((p, __i) => (
                  <Fragment key={__i}>
                    <C.A href={p.href} data-pillar-card="" data-accent={p.color} style={css(`flex:none;width:clamp(280px,26vw,480px);display:flex;flex-direction:column;gap:18px;outline:none`)}>
                      <div data-pillar-frame="" style={css(`position:relative;aspect-ratio:4/5;border-radius:12px;overflow:hidden;border:1px solid var(--hairline-dark);transition:border-color .6s cubic-bezier(.16,1,.3,1),box-shadow .6s cubic-bezier(.16,1,.3,1)`)}>
                        <img data-pillar-photo="" src={p.src} alt={p.alt} loading="lazy" style={css(`position:absolute;inset:-6% 0;width:100%;height:112%;object-fit:cover;will-change:transform`)} />
                        <span style={css(`position:absolute;top:16px;left:16px;display:inline-flex;align-items:center;gap:8px;height:28px;padding:0 10px;border-radius:12px;background:${p.color};color:var(--su-ink);font-size:12px;font-weight:600;letter-spacing:.02em`)}>
                          {p.title}
                          {p.adultTag}
                        </span>
                        <span data-pillar-icon="" style={css(`position:absolute;right:16px;bottom:16px;width:44px;height:44px;border-radius:50%;background:rgba(10,16,36,.72);border:1px solid var(--hairline-dark);display:grid;place-items:center;color:${p.color}`)}>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path data-pillar-icon-path="" d={p.icon} pathLength="1" strokeDasharray="1" strokeDashoffset="0" />
                          </svg>
                        </span>
                      </div>
                      <div style={css(`display:flex;flex-direction:column;gap:10px`)}>
                        <h3 style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(28px,2.2vw,44px);line-height:1;letter-spacing:-.02em`)}>
                          {p.tagline}
                        </h3>
                        <span data-pillar-line="" style={css(`display:block;height:1px;background:${p.color};transform:scaleX(0);transform-origin:left;transition:transform .6s cubic-bezier(.16,1,.3,1)`)}></span>
                      </div>
                      <p style={css(`margin:0;font-size:16px;line-height:1.5;color:rgba(255,255,255,.8)`)}>
                        {p.body}
                      </p>
                    </C.A>
                  </Fragment>
                ))}
              </div>
            </div>
          </section>
          <section id="app" data-screen-label="The app" style={css(`position:relative;z-index:3;overflow-x:clip;background:var(--su-ink);padding:15.625vw max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 0`)}>
            <div data-in-view="0.7">
              <div data-a-l="" style={css(`height:1px;background:var(--hairline-dark)`)}></div>
              <div style={css(`display:flex;flex-direction:column;align-items:flex-start;gap:24px;padding-top:24px`)}>
                <span style={css(`display:inline-block;overflow:hidden`)}>
                  <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                    02 · The app
                  </span>
                </span>
                <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(56px,7.8125vw,240px);line-height:1;letter-spacing:-.02em`)}>
                  One app. Built for your role.
                </h2>
                <p style={css(`margin:0;font-size:15px;line-height:1.5;color:rgba(255,255,255,.75);max-width:60ch`)}>
                  These example screens use illustrative data and fictional players. Features marked as coming are not live yet.
                </p>
                <div role="tablist" onKeyDown={tabKeys} aria-label="Choose a role" style={css(`display:inline-flex;padding:4px;border-radius:999px;border:1px solid var(--hairline-dark);gap:4px`)}>
                  {roles.map((ro, __i) => (
                    <Fragment key={__i}>
                      <button role="tab" aria-selected={ro.sel} tabIndex={rov(ro.sel)} onClick={ro.go} style={css(`cursor:pointer;min-height:44px;padding:0 22px;border-radius:999px;border:0;background:${ro.bg};color:${ro.fg};font-family:var(--font-body);font-size:13px;font-weight:700;letter-spacing:.02em;transition:background .3s cubic-bezier(.16,1,.3,1),color .3s cubic-bezier(.16,1,.3,1)`)}>
                        {ro.label}
                      </button>
                    </Fragment>
                  ))}
                </div>
              </div>
            </div>
            <div style={css(`display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:40px clamp(16px,1.0416666667vw,24px);margin-top:clamp(40px,5vw,80px);align-items:center;opacity:${roleO};transform:${roleT};transition:opacity .3s cubic-bezier(.16,1,.3,1),transform .3s cubic-bezier(.16,1,.3,1)`)}>
              <div style={css(`grid-column:${col5};display:flex;flex-direction:column`)}>
                <div role="tablist" onKeyDown={tabKeys} aria-orientation="vertical" aria-label="App screens" style={css(`display:flex;flex-direction:column;border-top:1px solid var(--hairline-dark)`)}>
                  {appTabs.map((at, __i) => (
                    <Fragment key={__i}>
                      <div style={css(`border-bottom:1px solid var(--hairline-dark)`)}>
                        <button role="tab" aria-selected={at.sel} tabIndex={rov(at.sel)} onClick={at.go} style={css(`cursor:pointer;width:100%;display:flex;align-items:center;gap:16px;min-height:64px;padding:0;background:transparent;border:0;text-align:left;color:${at.fg};font-family:var(--font-display);font-weight:800;font-size:clamp(24px,2vw,32px);letter-spacing:-.02em;transition:color .3s cubic-bezier(.16,1,.3,1)`)}>
                          <span style={css(`font-family:var(--font-body);font-size:12px;font-weight:600;letter-spacing:.08em;color:${at.numFg};min-width:22px`)}>
                            {at.n}
                          </span>
                          <span style={css(`flex:1`)}>
                            {at.label}
                          </span>
                          <span style={css(`width:10px;height:10px;border-radius:50%;background:${at.color};opacity:${at.dotO};transition:opacity .3s`)}></span>
                        </button>
                        <div style={css(`display:grid;transition:grid-template-rows .45s cubic-bezier(.16,1,.3,1);grid-template-rows:${at.rows}`)}>
                          <div style={css(`overflow:hidden`)}>
                            <p style={css(`margin:0;padding:0 0 18px 38px;font-size:16px;line-height:1.5;color:rgba(255,255,255,.8);max-width:40ch`)}>
                              {at.desc}
                            </p>
                            <div style={css(`display:flex;flex-wrap:wrap;gap:8px;padding:0 0 22px 38px`)}>
                              {at.hud.map((h, __i) => (
                                <Fragment key={__i}>
                                  <span style={css(`display:inline-flex;flex-direction:column;gap:2px;padding:10px 14px;border-radius:12px;background:rgba(10,16,36,.7);border:1px solid var(--hairline-dark)`)}>
                                    <span style={css(`font-size:12px;font-weight:600;letter-spacing:.02em;color:rgba(255,255,255,.72)`)}>
                                      {h.l}
                                    </span>
                                    <span style={css(`font-size:18px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--su-lime)`)}>
                                      {h.v}
                                    </span>
                                  </span>
                                </Fragment>
                              ))}
                              <span style={css(`align-self:center;font-size:12px;font-weight:600;letter-spacing:.02em;color:rgba(255,255,255,.72)`)}>
                                Illustrative
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Fragment>
                  ))}
                </div>
                <C.A href={roleHref} style={css(`margin-top:24px;align-self:flex-start;display:inline-flex;align-items:center;gap:8px;min-height:44px;font-size:13px;font-weight:600;letter-spacing:.02em;color:var(--su-lime)`)}>
                  {"[ "}
                  {roleLinkLabel}
                  {" ]"}
                </C.A>
                {isPlayer ? (
                  <>
                  <div style={css(`margin-top:28px;display:flex;flex-direction:column;gap:10px`)}>
                    <span style={css(`font-size:12px;font-weight:600;letter-spacing:.02em;color:rgba(255,255,255,.72)`)}>
                      How to film
                    </span>
                    <img src="/site/media/how-to-film.png" alt="How to film: phone on a tripod, level at chest height, side on, with the whole bowling action in frame" style={css(`width:100%;aspect-ratio:3/2;object-fit:cover;display:block;border-radius:8px`)} />
                  </div>
                  </>
                ) : null}
              </div>
              <div style={css(`grid-column:${col7};position:relative;display:flex;justify-content:center;padding:clamp(32px,4vw,64px) 0;border-radius:12px;background:var(--su-surface-1);border:1px solid var(--hairline-dark)`)}>
                <div style={css(`zoom:${phoneZoom};width:360px;height:740px;flex:none;border-radius:56px;background:#000;padding:10px;border:1px solid rgba(255,255,255,.16)`)}>
                  <div style={css(`position:relative;height:100%;border-radius:46px;background:var(--su-ink);overflow:hidden;display:flex;flex-direction:column`)}>
                    <div style={css(`flex:none;display:flex;justify-content:space-between;align-items:center;padding:14px 28px 8px;font-size:13px;font-weight:600`)}>
                      <span>
                        9:41
                      </span>
                      <span style={css(`width:100px;height:28px;border-radius:12px;background:#000`)}></span>
                      <span style={css(`width:24px;height:11px;border-radius:3px;border:1.5px solid rgba(255,255,255,.85)`)}></span>
                    </div>
                    <div style={css(`position:relative;flex:1`)}>
                      {screens.map((sc, __i) => (
                        <Fragment key={__i}>
                          <div aria-hidden={sc.hidden} style={css(`position:absolute;inset:0;display:flex;flex-direction:column;gap:12px;padding:4px 20px 0;opacity:${sc.o};transform:${sc.t};transition:opacity .5s cubic-bezier(.16,1,.3,1),transform .5s cubic-bezier(.16,1,.3,1);pointer-events:${sc.pe}`)}>
                            {sc.blocks.map((b, __i) => (
                              <Fragment key={__i}>
                                {b.isHeader ? (
                                  <>
                                  <div style={css(`display:flex;justify-content:space-between;align-items:center;margin:6px 0 2px`)}>
                                    <div style={css(`display:flex;align-items:center;gap:10px`)}>
                                      <img src="/brand/symbol_colour-on-dark.svg" alt="" style={css(`width:40px;height:40px`)} />
                                      <div>
                                        <div style={css(`font-size:12px;color:rgba(255,255,255,.72)`)}>
                                          {b.sub}
                                        </div>
                                        <div style={css(`font-family:var(--font-display);font-weight:800;font-size:22px`)}>
                                          {b.text}
                                        </div>
                                      </div>
                                    </div>
                                    <span style={css(`font-size:13px;font-weight:700;background:var(--su-lime);color:var(--su-ink);padding:8px 12px;border-radius:999px`)}>
                                      {b.chip}
                                    </span>
                                  </div>
                                  </>
                                ) : null}
                                {b.isTitle ? (
                                  <>
                                  <div style={css(`display:flex;align-items:center;gap:10px;margin:6px 0 2px`)}>
                                    <span style={css(`font-family:var(--font-display);font-weight:800;font-size:28px;letter-spacing:-.02em`)}>
                                      {b.text}
                                    </span>
                                    {b.chip ? (
                                      <>
                                      <span style={css(`font-size:12px;font-weight:700;background:var(--su-lime);color:var(--su-ink);padding:4px 9px;border-radius:999px`)}>
                                        {b.chip}
                                      </span>
                                      </>
                                    ) : null}
                                  </div>
                                  </>
                                ) : null}
                                {b.isSub ? (
                                  <>
                                  <div style={css(`font-size:14px;color:rgba(255,255,255,.78)`)}>
                                    {b.text}
                                  </div>
                                  </>
                                ) : null}
                                {b.isLime ? (
                                  <>
                                  <div style={css(`padding:18px;border-radius:12px;background:var(--su-lime);color:var(--su-ink)`)}>
                                    <div style={css(`font-size:12px;font-weight:700;letter-spacing:.08em`)}>
                                      {b.label}
                                    </div>
                                    <div style={css(`font-family:var(--font-display);font-weight:800;font-size:21px;line-height:1.1;margin-top:8px`)}>
                                      {b.text}
                                    </div>
                                  </div>
                                  </>
                                ) : null}
                                {b.isCard ? (
                                  <>
                                  <div style={css(`padding:14px;border-radius:8px;background:${b.bg};border:1px solid ${b.border}`)}>
                                    <div style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;color:${b.color}`)}>
                                      {b.label}
                                    </div>
                                    <div style={css(`font-size:15px;font-weight:600;margin-top:4px;line-height:1.35`)}>
                                      {b.text}
                                    </div>
                                  </div>
                                  </>
                                ) : null}
                                {b.isSplit ? (
                                  <>
                                  <div style={css(`display:grid;grid-template-columns:1fr 1fr;border-radius:8px;background:var(--su-surface-1)`)}>
                                    {b.items.map((it, __i) => (
                                      <Fragment key={__i}>
                                        <div style={css(`padding:14px`)}>
                                          <div style={css(`font-size:12px;font-weight:700;letter-spacing:.06em;color:${it.color}`)}>
                                            {it.label}
                                          </div>
                                          <div style={css(`font-size:14px;font-weight:600;margin-top:4px`)}>
                                            {it.text}
                                          </div>
                                        </div>
                                      </Fragment>
                                    ))}
                                  </div>
                                  </>
                                ) : null}
                                {b.isPhoto ? (
                                  <>
                                  <div style={css(`position:relative;aspect-ratio:${b.ratio};border-radius:8px;overflow:hidden`)}>
                                    <img src={b.src} alt="" style={css(`position:absolute;inset:0;width:100%;height:100%;object-fit:cover`)} />
                                    {b.traj ? (
                                      <>
                                      <svg viewBox="0 0 170 100" preserveAspectRatio="xMidYMid slice" style={css(`position:absolute;inset:0;width:100%;height:100%`)}>
                                        <path data-app-traj="" d="M52 18 C 96 12, 118 52, 128 78 S 150 58, 166 50" fill="none" stroke="#C6FF1A" strokeWidth=".9" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset="0" />
                                        <circle cx="128" cy="78" r="2.6" fill="none" stroke="#FBBF24" strokeWidth=".9" />
                                      </svg>
                                      <span style={css(`position:absolute;left:10px;top:10px;font-size:12px;font-weight:600;background:rgba(10,16,36,.8);padding:4px 8px;border-radius:6px`)}>
                                        Illustrative
                                      </span>
                                      </>
                                    ) : null}
                                  </div>
                                  </>
                                ) : null}
                                {b.isTiles ? (
                                  <>
                                  <div style={css(`display:grid;grid-template-columns:repeat(3,1fr);gap:8px`)}>
                                    {b.items.map((it, __i) => (
                                      <Fragment key={__i}>
                                        <div style={css(`padding:10px;border-radius:12px;background:var(--su-surface-1)`)}>
                                          <div style={css(`font-size:12px;font-weight:600;color:rgba(255,255,255,.72)`)}>
                                            {it.label}
                                          </div>
                                          <div style={css(`font-size:14px;font-weight:600;margin-top:3px`)}>
                                            {it.text}
                                          </div>
                                        </div>
                                      </Fragment>
                                    ))}
                                  </div>
                                  </>
                                ) : null}
                                {b.isProgress ? (
                                  <>
                                  <div>
                                    <div style={css(`display:flex;justify-content:space-between;font-size:12px;font-weight:700;letter-spacing:.08em`)}>
                                      <span style={css(`color:${b.color}`)}>
                                        {b.label}
                                      </span>
                                      <span style={css(`color:rgba(255,255,255,.72)`)}>
                                        {b.text}
                                      </span>
                                    </div>
                                    <div style={css(`height:6px;border-radius:6px;background:rgba(255,255,255,.1);margin-top:10px`)}>
                                      <div style={css(`width:${b.pct};height:100%;border-radius:6px;background:${b.color}`)}></div>
                                    </div>
                                  </div>
                                  </>
                                ) : null}
                                {b.isRows ? (
                                  <>
                                  <div style={css(`display:flex;flex-direction:column;gap:8px`)}>
                                    {b.items.map((it, __i) => (
                                      <Fragment key={__i}>
                                        <div style={css(`display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;background:${it.bg};border:1px solid ${it.border}`)}>
                                          <span style={css(`flex:none;width:36px;height:36px;border-radius:10px;background:${it.tint};display:grid;place-items:center;color:${it.color}`)}>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                              <path d={it.icon} />
                                            </svg>
                                          </span>
                                          <span style={css(`flex:1;min-width:0`)}>
                                            <span style={css(`display:block;font-size:14px;font-weight:600`)}>
                                              {it.text}
                                            </span>
                                            <span style={css(`display:block;font-size:12px;color:rgba(255,255,255,.72);margin-top:2px`)}>
                                              {it.sub}
                                            </span>
                                          </span>
                                          {it.check ? (
                                            <>
                                            <span style={css(`flex:none;width:24px;height:24px;border-radius:50%;border:1.5px solid ${it.color};background:${it.fill};display:grid;place-items:center`)}>
                                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0A1024" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`opacity:${it.tickO}`)}>
                                                <path d="M5 12l5 5 9-10" />
                                              </svg>
                                            </span>
                                            </>
                                          ) : null}
                                          {it.tag ? (
                                            <>
                                            <span style={css(`flex:none;font-size:12px;font-weight:600;color:${it.color}`)}>
                                              {it.tag}
                                            </span>
                                            </>
                                          ) : null}
                                        </div>
                                      </Fragment>
                                    ))}
                                  </div>
                                  </>
                                ) : null}
                                {b.isBars ? (
                                  <>
                                  <div style={css(`display:flex;flex-direction:column;gap:16px`)}>
                                    {b.items.map((it, __i) => (
                                      <Fragment key={__i}>
                                        <div style={css(`display:flex;flex-direction:column;gap:8px`)}>
                                          <div style={css(`display:flex;justify-content:space-between;font-size:14px;font-weight:600`)}>
                                            <span>
                                              {it.label}
                                            </span>
                                            <span style={css(`color:${b.color}`)}>
                                              {it.text}
                                            </span>
                                          </div>
                                          <div style={css(`display:grid;grid-template-columns:repeat(5,1fr);gap:4px`)}>
                                            {it.segs.map((sg, __i) => (
                                              <Fragment key={__i}>
                                                <span style={css(`height:10px;border-radius:3px;background:${sg}`)}></span>
                                              </Fragment>
                                            ))}
                                          </div>
                                        </div>
                                      </Fragment>
                                    ))}
                                  </div>
                                  </>
                                ) : null}
                                {b.isBubbles ? (
                                  <>
                                  <div style={css(`display:flex;flex-direction:column;gap:10px`)}>
                                    <div style={css(`align-self:flex-end;max-width:85%;background:#fff;color:var(--su-ink);padding:11px 14px;border-radius:8px 16px 4px 16px;font-size:14px;font-weight:500;line-height:1.4`)}>
                                      {b.q}
                                    </div>
                                    <div style={css(`align-self:flex-start;max-width:92%;background:var(--su-surface-1);padding:12px 14px;border-radius:8px 16px 16px 4px;font-size:14px;line-height:1.5`)}>
                                      {b.a}
                                    </div>
                                    <div style={css(`font-size:12px;color:rgba(255,255,255,.72)`)}>
                                      Illustrative conversation
                                    </div>
                                  </div>
                                  </>
                                ) : null}
                                {b.isCream ? (
                                  <>
                                  <div style={css(`padding:16px;border-radius:18px;background:var(--su-cream);color:var(--su-ink);display:flex;flex-direction:column`)}>
                                    <div style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;color:var(--su-ink);margin-bottom:4px`)}>
                                      {b.label}
                                    </div>
                                    {b.items.map((it, __i) => (
                                      <Fragment key={__i}>
                                        <div style={css(`display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--hairline-light)`)}>
                                          <span>
                                            <span style={css(`display:block;font-size:14px;font-weight:600`)}>
                                              {it.text}
                                            </span>
                                            <span style={css(`display:block;font-size:12px;color:var(--text-on-light-muted);margin-top:2px`)}>
                                              {it.sub}
                                            </span>
                                          </span>
                                          <span style={css(`flex:none;width:40px;height:24px;border-radius:999px;background:${it.track};position:relative`)}>
                                            <span style={css(`position:absolute;top:3px;left:${it.knob};width:18px;height:18px;border-radius:50%;background:#fff`)}></span>
                                          </span>
                                        </div>
                                      </Fragment>
                                    ))}
                                  </div>
                                  </>
                                ) : null}
                                {b.isButton ? (
                                  <>
                                  <span style={css(`display:block;text-align:center;background:${b.color};color:var(--su-ink);font-size:15px;font-weight:700;padding:14px;border-radius:999px`)}>
                                    {b.text}
                                  </span>
                                  </>
                                ) : null}
                              </Fragment>
                            ))}
                          </div>
                        </Fragment>
                      ))}
                    </div>
                    <div style={css(`flex:none;display:grid;grid-template-columns:repeat(${phoneTabCount},1fr);padding:10px 4px 22px;border-top:1px solid var(--hairline-dark);background:var(--su-ink);position:relative;z-index:2`)}>
                      {phoneTabs.map((pt, __i) => (
                        <Fragment key={__i}>
                          <button onClick={pt.go} aria-label={pt.label} style={css(`border:0;background:transparent;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;padding:4px 0;min-height:44px;font-family:var(--font-body);font-size:12px;font-weight:600;color:${pt.fg}`)}>
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d={pt.d} />
                            </svg>
                            {pt.short}
                          </button>
                        </Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <div aria-hidden="true" style={css(`position:relative;z-index:3;background:var(--su-ink);padding:15.625vw 0 10vw;overflow:hidden`)}>
            <div style={css(`transform:rotate(-2deg);background:rgba(255,255,255,.05);padding:2vw 0;margin:0 -5vw`)}>
              <div data-marquee="" style={css(`display:flex;width:max-content;align-items:center;font-family:var(--font-display);font-weight:800;font-size:clamp(56px,10.4166666667vw,300px);line-height:1;letter-spacing:-.02em;white-space:nowrap`)}>
                {marquee.map((m, __i) => (
                  <Fragment key={__i}>
                    <span style={css(`display:flex;align-items:center;gap:4vw;padding-right:4vw`)}>
                      <span style={css(`color:${m.c}`)}>
                        {m.t}
                      </span>
                      <svg data-marquee-icon="" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="#C6FF1A" strokeWidth="1.5" strokeLinecap="round" style={css(`width:.6em;height:.6em;flex:none`)}>
                        <circle cx="12" cy="12" r="9" />
                        <path d="M8 4.5c2.5 4.5 2.5 10.5 0 15M16 4.5c-2.5 4.5-2.5 10.5 0 15" />
                      </svg>
                    </span>
                  </Fragment>
                ))}
              </div>
            </div>
          </div>
          <section id="features" data-screen-label="Benefits" style={css(`position:relative;z-index:3;background:var(--surface-sport-dark);padding:0 max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 15.625vw`)}>
            <div data-in-view="0.7">
              <div data-a-l="" style={css(`height:1px;background:var(--hairline-dark)`)}></div>
              <div style={css(`display:flex;flex-direction:column;align-items:flex-start;gap:24px;padding-top:24px`)}>
                <span style={css(`display:inline-block;overflow:hidden;align-self:start`)}>
                  <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                    03 · Features
                  </span>
                </span>
                <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(56px,7.8125vw,240px);line-height:1;letter-spacing:-.02em`)}>
                  What you get with ShiftUp.
                </h2>
              </div>
            </div>
            <div data-cards-scale="" style={css(`display:grid;grid-template-columns:${cardCols};gap:clamp(12px,1.0416666667vw,40px);margin-top:clamp(48px,6vw,120px)`)}>
              {cards.map((c, __i) => (
                <Fragment key={__i}>
                  <article data-card="" data-mini-card="" data-accent={c.color} style={css(`display:flex;flex-direction:column;gap:18px;padding:clamp(20px,1.8vw,32px);border-radius:0 12px 12px;background:var(--su-cream);color:var(--su-ink);outline:1px solid transparent;transition:outline-color .4s cubic-bezier(.16,1,.3,1)`)}>
                    <div style={css(`display:flex;justify-content:space-between;align-items:center;gap:12px`)}>
                      <span style={css(`font-size:12px;font-weight:600;letter-spacing:.02em;color:var(--su-ink)`)}>
                        {c.n}
                      </span>
                      <span style={css(`display:inline-flex;align-items:center;gap:8px;height:28px;padding:0 10px;border-radius:12px;background:var(--su-ink);color:var(--su-white);font-size:12px;font-weight:600;letter-spacing:.02em`)}>
                        <span style={css(`width:8px;height:8px;border-radius:50%;background:${c.color}`)}></span>
                        {c.tag}
                      </span>
                    </div>
                    <div data-mini-inset="" style={css(`height:176px;border-radius:8px;background:var(--su-ink);color:var(--su-white);padding:14px;overflow:hidden;display:flex;flex-direction:column;gap:10px;transition:transform .5s cubic-bezier(.16,1,.3,1)`)}>
                      {c.mAnalysis ? (
                        <>
                        <div style={css(`position:relative;flex:1;border-radius:10px;overflow:hidden`)}>
                          <img src="/site/photos/06.webp" alt="" loading="lazy" style={css(`position:absolute;inset:0;width:100%;height:100%;object-fit:cover`)} />
                          <svg viewBox="0 0 170 80" preserveAspectRatio="xMidYMid slice" style={css(`position:absolute;inset:0;width:100%;height:100%`)}>
                            <path data-mini-draw="" d="M60 12 C 100 8, 118 40, 126 62 S 150 46, 166 40" fill="none" stroke="#C6FF1A" strokeWidth=".9" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset="0" />
                          </svg>
                        </div>
                        <span data-mini-rise="" style={css(`align-self:flex-start;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:8px;border:1px solid rgba(251,191,36,.6);color:#FBBF24;font-size:12px;font-weight:700;letter-spacing:.06em`)}>
                          Technical focus
                        </span>
                        </>
                      ) : null}
                      {c.mAcademy ? (
                        <>
                        {c.rows.map((r, __i) => (
                          <Fragment key={__i}>
                            <div style={css(`display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:var(--su-surface-1)`)}>
                              <span style={css(`flex:none;width:22px;height:22px;border-radius:50%;border:1.5px solid #2DD4BF;display:grid;place-items:center`)}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#2DD4BF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path data-mini-draw="" d="M5 12l5 5 9-10" pathLength="1" strokeDasharray="1" strokeDashoffset={r.off} />
                                </svg>
                              </span>
                              <span style={css(`font-size:13px;font-weight:600`)}>
                                {r.t}
                              </span>
                            </div>
                          </Fragment>
                        ))}
                        </>
                      ) : null}
                      {c.mWellness ? (
                        <>
                        {c.bars.map((r, __i) => (
                          <Fragment key={__i}>
                            <div style={css(`display:flex;flex-direction:column;gap:6px`)}>
                              <div style={css(`display:flex;justify-content:space-between;font-size:12px;font-weight:600`)}>
                                <span>
                                  {r.l}
                                </span>
                                <span style={css(`color:#F472B6`)}>
                                  {r.v}
                                </span>
                              </div>
                              <div style={css(`position:relative;height:8px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden`)}>
                                <span data-mini-fill="" style={css(`position:absolute;left:0;top:0;bottom:0;width:${r.w};background:#F472B6;border-radius:4px;transform-origin:left`)}></span>
                              </div>
                            </div>
                          </Fragment>
                        ))}
                        </>
                      ) : null}
                      {c.mCommunity ? (
                        <>
                        <div data-mini-rise="" style={css(`display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:12px;background:var(--su-surface-1);flex:1`)}>
                          <div style={css(`display:flex;align-items:center;gap:8px`)}>
                            <span style={css(`width:26px;height:26px;border-radius:50%;background:rgba(96,165,250,.35)`)}></span>
                            <span style={css(`font-size:13px;font-weight:600`)}>
                              Seam bowler
                            </span>
                            <span style={css(`margin-left:auto;font-size:12px;color:rgba(255,255,255,.72)`)}>
                              18+ · Illustrative
                            </span>
                          </div>
                          <span style={css(`font-size:13px;line-height:1.4;color:rgba(255,255,255,.85)`)}>
                            Front arm finally staying up. Three weeks of drills.
                          </span>
                          <div style={css(`display:flex;gap:14px;margin-top:auto;color:#60A5FA;font-size:12px;font-weight:600`)}>
                            <span style={css(`display:inline-flex;align-items:center;gap:6px`)}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M7 11V20H4v-9zM7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.6 10H19c1.2 0 2 1 1.8 2.2l-1.2 6A2 2 0 0 1 17.6 20H7" />
                              </svg>
                              Respect
                            </span>
                            <span style={css(`display:inline-flex;align-items:center;gap:6px`)}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M9 17l-5-5 5-5M4 12h11a5 5 0 0 1 5 5v2" />
                              </svg>
                              Reply
                            </span>
                          </div>
                        </div>
                        </>
                      ) : null}
                      {c.mCoach ? (
                        <>
                        <div data-mini-rise="" style={css(`align-self:flex-end;max-width:88%;background:#fff;color:var(--su-ink);padding:8px 12px;border-radius:12px 12px 4px 12px;font-size:12px;font-weight:600`)}>
                          What should I work on?
                        </div>
                        <div data-mini-rise="" style={css(`align-self:flex-start;max-width:92%;background:var(--su-surface-1);padding:8px 12px;border-radius:12px 12px 12px 4px;font-size:12px;line-height:1.45`)}>
                          Start with your front arm.
                        </div>
                        <span data-mini-rise="" style={css(`align-self:flex-start;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:8px;background:#C6FF1A;color:#0A1024;font-size:12px;font-weight:700`)}>
                          Three short drills
                        </span>
                        </>
                      ) : null}
                      {c.mScores ? (
                        <>
                        <div style={css(`display:flex;align-items:center;justify-content:space-between`)}>
                          <span style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;color:#C6FF1A`)}>
                            Scores
                          </span>
                          <span style={css(`font-size:12px;color:rgba(255,255,255,.72)`)}>
                            Illustrative
                          </span>
                        </div>
                        <span data-mini-count="1250" style={css(`font-family:var(--font-display);font-weight:800;font-size:40px;line-height:1;font-variant-numeric:tabular-nums;color:#C6FF1A`)}>
                          1,250
                        </span>
                        <div style={css(`margin-top:auto;display:flex;flex-direction:column;gap:6px`)}>
                          <div style={css(`position:relative;height:8px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden`)}>
                            <span data-mini-fill="" style={css(`position:absolute;left:0;top:0;bottom:0;width:50%;background:#C6FF1A;border-radius:4px;transform-origin:left`)}></span>
                          </div>
                          <span style={css(`font-size:12px;font-weight:600`)}>
                            Earn Scores as you train
                          </span>
                        </div>
                        </>
                      ) : null}
                    </div>
                    <h3 style={css(`margin:6px 0 0;font-family:var(--font-display);font-weight:800;font-size:clamp(28px,2.3vw,44px);line-height:1;letter-spacing:-.02em`)}>
                      {c.title}
                    </h3>
                    <p style={css(`margin:0;font-size:16px;line-height:1.5;color:var(--text-on-light-muted)`)}>
                      {c.body}
                    </p>
                  </article>
                </Fragment>
              ))}
            </div>
          </section>
          <section id="roadmap" data-screen-label="Roadmap" style={css(`position:relative;z-index:3;background:var(--surface-sport-light);color:var(--su-ink);padding:0 max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 15.625vw`)}>
            <div data-in-view="0.7">
              <div data-a-l="" style={css(`height:1px;background:rgba(10,16,36,.18)`)}></div>
              <div style={css(`display:flex;flex-direction:column;align-items:flex-start;gap:24px;padding-top:24px`)}>
                <span style={css(`display:inline-block;overflow:hidden;align-self:start`)}>
                  <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(10,16,36,.72)`)}>
                    04 · Roadmap
                  </span>
                </span>
                <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(56px,7.8125vw,240px);line-height:1;letter-spacing:-.02em`)}>
                  ShiftUp today and what's next.
                </h2>
              </div>
            </div>
            <div data-roadmap="" style={css(`position:relative;height:clamp(1100px,135vw,2000px);margin-top:clamp(48px,6vw,120px)`)}>
              <svg viewBox="0 0 200 1000" preserveAspectRatio="none" aria-hidden="true" style={css(`position:absolute;left:0;top:0;width:clamp(60px,12vw,220px);height:100%`)}>
                <path d="M100 0 C 20 120, 180 220, 100 330 S 20 540, 100 640 S 180 860, 100 1000" fill="none" stroke="rgba(10,16,36,.15)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                <path data-roadmap-path="" d="M100 0 C 20 120, 180 220, 100 330 S 20 540, 100 640 S 180 860, 100 1000" fill="none" stroke="#0A1024" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
              {roadmap.map((r, __i) => (
                <Fragment key={__i}>
                  <div data-roadmap-item="" style={css(`position:absolute;left:clamp(80px,15vw,280px);right:0;top:${r.top};display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px 32px;padding-top:20px;border-top:1px solid rgba(10,16,36,.18)`)}>
                    <span style={css(`display:flex;align-items:center;gap:10px;font-size:12px;font-weight:600;letter-spacing:.02em;color:var(--su-ink)`)}>
                      <span style={css(`width:10px;height:10px;box-sizing:border-box;border-radius:50%;background:${r.color};border:2px solid var(--su-ink)`)}></span>
                      {r.status}
                    </span>
                    <div style={css(`display:flex;flex-direction:column;gap:10px`)}>
                      <span style={css(`font-family:var(--font-display);font-weight:800;font-size:clamp(28px,2.6vw,52px);line-height:1;letter-spacing:-.02em`)}>
                        {r.title}
                      </span>
                      <span style={css(`font-size:16px;line-height:1.5;color:rgba(10,16,36,.78);max-width:48ch`)}>
                        {r.body}
                      </span>
                    </div>
                  </div>
                </Fragment>
              ))}
            </div>
          </section>
          <section id="start" data-screen-label="Final CTA" data-in-view="0.7" style={css(`position:relative;z-index:3;scroll-margin-top:120px;background:var(--su-ink);padding:clamp(112px,9vw,168px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 8vw`)}>
            <div data-a-l="" style={css(`height:1px;background:var(--hairline-dark)`)}></div>
            <h2 data-a-h="" style={css(`margin:24px 0 0;font-family:var(--font-display);font-weight:800;font-size:clamp(56px,7.8125vw,240px);line-height:1;letter-spacing:-.02em;max-width:14ch`)}>
              Your next net session starts here.
            </h2>
            <div style={css(`display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:28px clamp(16px,1.0416666667vw,24px);margin-top:clamp(32px,3vw,56px);align-items:end`)}>
              <p data-a-p="" data-indent="0px" style={css(`grid-column:${col7};margin:0;font-size:max(14px,.9375vw);line-height:1.55;color:rgba(255,255,255,.88);max-width:${redMax}`)}>
                Record your technique, identify what to work on and take a clear training plan into your next session.
              </p>
              <div style={css(`grid-column:${ctaCol};display:flex;justify-content:${ctaJustify}`)}>
                <span style={css(`display:inline-block;overflow:hidden;padding:4px;width:${pillW}`)}>
                  <span data-a-t="" style={css(`display:block`)}>
                    <Link href="/auth/sign-up" data-pill="" style={css(`display:inline-flex;align-items:center;justify-content:${pillJustify};gap:14px;padding:18px 18px 18px 34px;border-radius:999px;background:var(--su-lime);color:var(--su-ink);font-family:var(--font-display);font-weight:800;font-size:17px;letter-spacing:-.01em;min-height:52px;width:${pillW};transition:background .3s cubic-bezier(.16,1,.3,1),transform .15s cubic-bezier(.16,1,.3,1)`)}>
                      Start for free
                      <span style={css(`position:relative;flex:none;width:32px;height:32px;border-radius:50%;background:var(--su-ink);color:var(--su-lime);overflow:hidden`)}>
                        <span data-pill-a="" style={css(`position:absolute;inset:0;display:grid;place-items:center;transition:transform .3s cubic-bezier(.16,1,.3,1)`)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M7 17L17 7M8 7h9v9" />
                          </svg>
                        </span>
                        <span data-pill-b="" style={css(`position:absolute;inset:0;display:grid;place-items:center;transform:translate(-100%,100%);transition:transform .3s cubic-bezier(.16,1,.3,1)`)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M7 17L17 7M8 7h9v9" />
                          </svg>
                        </span>
                      </span>
                    </Link>
                  </span>
                </span>
              </div>
            </div>
          </section>
          </main>
          <C.SiteFooter onHome={true} physics={true} />
        </div>
      </div>
    </>
  );
}
