/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-explicit-any */
// @ts-nocheck
/* MAINTENANCE: this file began as generated output (dc2tsx.py from Subpage.dc.html). The generator and the .dc.html source are not in this repository, and the committed file has since been edited by hand (V7 phase 1 onwards). Treat it as the maintained source and edit it directly. Do not regenerate it from an external copy of the design without a reviewed diff: that would overwrite the V7 copy and layout. See docs/design-v7/HOMEPAGE_AUDIT.md. */
import { Fragment } from 'react';
import Link from 'next/link';
import { css } from './css';
import { rov, tabKeys } from './tab-keys';

export function renderSubpage(v: any, C: any) {
  const { appTabs, benefitCols, col5, col7, ctaAlign, ctaCol, ctaW, heroImgCol, heroTextCol, key, pg, phoneTabCount, phoneTabs, phoneZoom, photoPos, planCols, planFoot, plans, roleCols, safetyPoints, screens, stepCols } = v;
  return (
    <>
      <div data-su-root="" style={css(`position:fixed;inset:0;background:var(--su-ink)`)}>
        <C.SiteNav current={key} />
        <div data-scrollbar="" aria-hidden="true" style={css(`position:fixed;top:0;right:0;width:12px;height:100vh;z-index:60;display:flex;justify-content:flex-end`)}>
          <div data-scrollthumb="" style={css(`width:6px;height:80px;margin-right:3px;border-radius:6px;background:rgba(255,255,255,.7);opacity:0`)}></div>
        </div>
        <div id="scroll-container" style={css(`position:absolute;inset:0;overflow-y:auto;scrollbar-width:none`)}>
          <main id="main">
          <section id="top" data-hero="" data-screen-label="Hero" style={css(`padding:clamp(140px,14vw,200px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) clamp(64px,8vw,128px)`)}>
            <div style={css(`display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:40px clamp(16px,1.0416666667vw,24px);align-items:center`)}>
              <div style={css(`grid-column:${heroTextCol};display:flex;flex-direction:column;gap:28px`)}>
                <span style={css(`display:inline-block;overflow:hidden;align-self:flex-start`)}>
                  <span data-a-t="" style={css(`display:inline-flex;align-items:center;gap:10px;height:30px;padding:0 12px;border-radius:12px;border:1px solid var(--hairline-dark);font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase`)}>
                    <span style={css(`width:8px;height:8px;border-radius:50%;background:${pg.accent}`)}></span>
                    {pg.badge}
                  </span>
                </span>
                <h1 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(34px,5vw,96px);line-height:1;letter-spacing:-.02em`)}>
                  {pg.h1a}
                  {" "}
                  <span style={css(`color:${pg.accent}`)}>
                    {pg.h1b}
                  </span>
                </h1>
                <p data-a-p="" data-indent="0px" style={css(`margin:0;font-size:18px;line-height:1.55;color:rgba(255,255,255,.85);max-width:46ch`)}>
                  {pg.lede}
                </p>
                <div style={css(`display:flex;flex-wrap:wrap;align-items:center;gap:16px 28px`)}>
                  <span style={css(`display:inline-block;overflow:hidden;padding:4px`)}>
                    <Link href="/auth/sign-up" data-a-t="" data-pill="" style={css(`display:inline-flex;align-items:center;gap:14px;padding:14px 14px 14px 28px;border-radius:999px;background:var(--su-lime);color:var(--su-ink);font-family:var(--font-display);font-weight:800;font-size:17px;min-height:52px;transition:background .3s cubic-bezier(.16,1,.3,1),transform .15s cubic-bezier(.16,1,.3,1)`)}>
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
                  <span style={css(`display:inline-block;overflow:hidden`)}>
                    <a href="#app" data-anchor="app" data-a-t="" style={css(`display:inline-flex;align-items:center;min-height:44px;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${pg.accent}`)}>
                      [ See it in the app ]
                    </a>
                  </span>
                </div>
              </div>
              <div data-a-o="" style={css(`grid-column:${heroImgCol};position:relative;aspect-ratio:4/5;max-height:72vh;border-radius:20px;overflow:hidden;border:1px solid var(--hairline-dark)`)}>
                <img src={pg.photo} alt={pg.photoAlt} style={css(`position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${photoPos}`)} />
              </div>
            </div>
          </section>
          <section id="how" data-screen-label="How it works" data-in-view="0.8" style={css(`background:var(--su-cream);color:var(--su-ink);padding:clamp(64px,8vw,140px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2))`)}>
            <div data-a-l="" style={css(`height:1px;background:var(--hairline-light)`)}></div>
            <div style={css(`display:flex;flex-direction:column;align-items:flex-start;gap:20px;padding-top:24px`)}>
              <span style={css(`display:inline-block;overflow:hidden`)}>
                <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--su-ink)`)}>
                  {pg.bandEyebrow}
                </span>
              </span>
              <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(32px,4.8vw,96px);line-height:1;letter-spacing:-.02em`)}>
                {pg.bandTitle}
              </h2>
            </div>
            <div style={css(`display:grid;grid-template-columns:${stepCols};gap:0 clamp(16px,1.0416666667vw,24px);margin-top:clamp(40px,4vw,72px)`)}>
              {pg.steps.map((st, __i) => (
                <Fragment key={__i}>
                  <div style={css(`display:flex;flex-direction:column;gap:14px;padding:24px 0 32px;border-top:1px solid var(--hairline-light)`)}>
                    <span style={css(`font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--su-ink)`)}>
                      {st.n}
                    </span>
                    <span style={css(`font-family:var(--font-display);font-weight:800;font-size:clamp(28px,2.4vw,44px);line-height:1;letter-spacing:-.02em`)}>
                      {st.t}
                    </span>
                    <p data-a-o="" style={css(`margin:0;font-size:16px;line-height:1.5;color:var(--text-on-light-muted)`)}>
                      {st.b}
                    </p>
                  </div>
                </Fragment>
              ))}
            </div>
          </section>
          <section id="app" data-screen-label="App showcase" style={css(`padding:clamp(80px,10vw,160px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 0`)}>
            <div data-in-view="0.75">
              <div data-a-l="" style={css(`height:1px;background:var(--hairline-dark)`)}></div>
              <div style={css(`display:flex;flex-direction:column;align-items:flex-start;gap:20px;padding-top:24px`)}>
                <span style={css(`display:inline-block;overflow:hidden`)}>
                  <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                    In the app
                  </span>
                </span>
                <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(32px,4.8vw,96px);line-height:1;letter-spacing:-.02em`)}>
                  {pg.appTitle}
                </h2>
              </div>
            </div>
            <div style={css(`display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:40px clamp(16px,1.0416666667vw,24px);margin-top:clamp(40px,5vw,80px);align-items:center`)}>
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
                                    <span style={css(`font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.72)`)}>
                                      {h.l}
                                    </span>
                                    <span style={css(`font-size:18px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--su-lime)`)}>
                                      {h.v}
                                    </span>
                                  </span>
                                </Fragment>
                              ))}
                              <span style={css(`align-self:center;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.72)`)}>
                                Illustrative
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Fragment>
                  ))}
                </div>
                {pg.film ? (
                  <>
                  <div style={css(`margin-top:28px;display:flex;flex-direction:column;gap:10px`)}>
                    <span style={css(`font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.72)`)}>
                      How to film
                    </span>
                    <img src="/site/media/how-to-film.png" alt="How to film: phone on a tripod, level at chest height, side on, with the whole bowling action in frame" style={css(`width:100%;aspect-ratio:3/2;object-fit:cover;display:block;border-radius:16px`)} />
                  </div>
                  </>
                ) : null}
              </div>
              <div style={css(`grid-column:${col7};position:relative;display:flex;justify-content:center;padding:clamp(32px,4vw,64px) 0;border-radius:20px;background:var(--su-surface-1);border:1px solid var(--hairline-dark)`)}>
                <div style={css(`zoom:${phoneZoom};width:360px;height:740px;flex:none;border-radius:56px;background:#000;padding:10px;border:1px solid rgba(255,255,255,.16)`)}>
                  <div style={css(`position:relative;height:100%;border-radius:46px;background:var(--su-ink);overflow:hidden;display:flex;flex-direction:column`)}>
                    <div style={css(`flex:none;display:flex;justify-content:space-between;align-items:center;padding:14px 28px 8px;font-size:13px;font-weight:600`)}>
                      <span>
                        9:41
                      </span>
                      <span style={css(`width:100px;height:28px;border-radius:20px;background:#000`)}></span>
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
                                  <div style={css(`padding:18px;border-radius:20px;background:var(--su-lime);color:var(--su-ink)`)}>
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
                                  <div style={css(`padding:14px;border-radius:16px;background:${b.bg};border:1px solid ${b.border}`)}>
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
                                  <div style={css(`display:grid;grid-template-columns:1fr 1fr;border-radius:16px;background:var(--su-surface-1)`)}>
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
                                  <div style={css(`position:relative;aspect-ratio:${b.ratio};border-radius:16px;overflow:hidden`)}>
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
                                {b.isRender3D ? (
                                  <>
                                  <div style={css(`position:relative;aspect-ratio:${b.ratio};border-radius:16px;overflow:hidden;background:#0A1024`)}>
                                    <img src="/site/media/3d-front-on.jpg" alt="3D replay of a bowling action inside a cricket ground" style={css(`position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover`)} />
                                    <div role="img" aria-label="3D view active" style={css(`position:absolute;left:8px;top:8px;display:inline-flex;padding:2px;border-radius:999px;background:rgba(10,16,36,.86);border:1px solid rgba(255,255,255,.16);pointer-events:none`)}>
                                      <span style={css(`min-width:30px;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:800;text-align:center;color:rgba(255,255,255,.85)`)}>
                                        2D
                                      </span>
                                      <span style={css(`min-width:30px;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:800;text-align:center;background:#C6FF1A;color:#0A1024`)}>
                                        3D
                                      </span>
                                    </div>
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
                                          {it.hasImg ? (
                                            <>
                                            <img src={it.img} alt="" style={css(`flex:none;width:44px;height:44px;border-radius:10px;object-fit:cover`)} />
                                            </>
                                          ) : null}
                                          {it.noImg ? (
                                            <>
                                            <span style={css(`flex:none;width:36px;height:36px;border-radius:10px;background:${it.tint};display:grid;place-items:center;color:${it.color}`)}>
                                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                <path d={it.icon} />
                                              </svg>
                                            </span>
                                            </>
                                          ) : null}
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
                                    <div style={css(`align-self:flex-end;max-width:85%;background:#fff;color:var(--su-ink);padding:11px 14px;border-radius:16px 16px 4px 16px;font-size:14px;font-weight:500;line-height:1.4`)}>
                                      {b.q}
                                    </div>
                                    <div style={css(`align-self:flex-start;max-width:92%;background:var(--su-surface-1);padding:12px 14px;border-radius:16px 16px 16px 4px;font-size:14px;line-height:1.5`)}>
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
                                {b.isPost ? (
                                  <>
                                  <div style={css(`padding:12px;border-radius:16px;background:var(--su-surface-1);display:flex;flex-direction:column;gap:10px`)}>
                                    <div style={css(`display:flex;align-items:center;gap:10px`)}>
                                      <span style={css(`width:32px;height:32px;border-radius:50%;background:rgba(96,165,250,.35)`)}></span>
                                      <span>
                                        <span style={css(`display:block;font-size:14px;font-weight:600`)}>
                                          {b.who}
                                        </span>
                                        <span style={css(`display:block;font-size:12px;color:rgba(255,255,255,.72)`)}>
                                          {b.what}
                                        </span>
                                      </span>
                                    </div>
                                    <div style={css(`position:relative;aspect-ratio:17/10;border-radius:12px;overflow:hidden`)}>
                                      <img src={b.src} alt="" style={css(`position:absolute;inset:0;width:100%;height:100%;object-fit:cover`)} />
                                      <span style={css(`position:absolute;left:8px;top:8px;font-size:12px;font-weight:600;background:rgba(10,16,36,.8);padding:4px 8px;border-radius:6px`)}>
                                        18+ · Illustrative
                                      </span>
                                    </div>
                                    <div style={css(`display:flex;gap:16px;color:#60A5FA;font-size:13px;font-weight:600`)}>
                                      <span style={css(`display:inline-flex;align-items:center;gap:6px;min-height:28px`)}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                          <path d="M7 11V20H4v-9zM7 11l4-7c1.5 0 2.5 1 2.2 2.6L12.6 10H19c1.2 0 2 1 1.8 2.2l-1.2 6A2 2 0 0 1 17.6 20H7" />
                                        </svg>
                                        Respect
                                      </span>
                                      <span style={css(`display:inline-flex;align-items:center;gap:6px;min-height:28px`)}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                          <path d="M9 17l-5-5 5-5M4 12h11a5 5 0 0 1 5 5v2" />
                                        </svg>
                                        Reply
                                      </span>
                                    </div>
                                  </div>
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
          {pg.safety ? (
            <>
            <section id="safety" data-screen-label="Safeguarding" style={css(`padding:clamp(80px,10vw,160px) .62vw 0`)}>
              <div data-in-view="0.8" style={css(`border-radius:20px;background:var(--su-cream);color:var(--su-ink);padding:clamp(32px,5.2vw,100px) max(clamp(20px,4.2vw,64px),calc((100vw - 1200px) / 2 - .62vw));display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:40px clamp(16px,1.0416666667vw,24px);align-items:center`)}>
                <div data-a-o="" style={css(`grid-column:${col5};position:relative;aspect-ratio:4/3;border-radius:20px;overflow:hidden`)}>
                  <img src="/site/photos/12.webp" alt="A parent's hand resting on a junior player's shoulder" loading="lazy" style={css(`position:absolute;inset:0;width:100%;height:100%;object-fit:cover`)} />
                </div>
                <div style={css(`grid-column:${col7};display:flex;flex-direction:column;gap:22px`)}>
                  <span style={css(`display:inline-block;overflow:hidden;align-self:flex-start`)}>
                    <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--su-ink)`)}>
                      Safeguarding
                    </span>
                  </span>
                  <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(30px,4.2vw,80px);line-height:1;letter-spacing:-.02em`)}>
                    {pg.safetyTitle}
                  </h2>
                  <p style={css(`margin:0;font-size:17px;line-height:1.55;color:var(--text-on-light-muted);max-width:48ch`)}>
                    {pg.safetyBody}
                  </p>
                  <ul style={css(`list-style:none;margin:0;padding:0;display:flex;flex-direction:column`)}>
                    {safetyPoints.map((sf, __i) => (
                      <Fragment key={__i}>
                        <li style={css(`display:flex;gap:14px;align-items:center;padding:14px 0;border-top:1px solid var(--hairline-light);font-size:16px`)}>
                          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#D0112B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
                            <path d="M8.5 12l2.5 2.5 4.5-5" />
                          </svg>
                          {sf}
                        </li>
                      </Fragment>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
            </>
          ) : null}
          <section id="benefits" data-screen-label="Benefits" style={css(`padding:clamp(80px,10vw,160px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 0`)}>
            <div data-in-view="0.75">
              <div data-a-l="" style={css(`height:1px;background:var(--hairline-dark)`)}></div>
              <div style={css(`display:flex;flex-direction:column;align-items:flex-start;gap:20px;padding-top:24px`)}>
                <span style={css(`display:inline-block;overflow:hidden`)}>
                  <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                    {pg.benefitsEyebrow}
                  </span>
                </span>
                <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(32px,4.8vw,96px);line-height:1;letter-spacing:-.02em`)}>
                  {pg.benefitsTitle}
                </h2>
              </div>
            </div>
            <div data-in-view="0.85" style={css(`display:grid;grid-template-columns:${benefitCols};gap:clamp(12px,1.0416666667vw,24px);margin-top:clamp(40px,5vw,72px)`)}>
              {pg.benefits.map((bf, __i) => (
                <Fragment key={__i}>
                  <div data-a-o="" style={css(`display:flex;flex-direction:column;gap:14px;padding:28px;border-radius:20px;background:var(--su-surface-1);border:1px solid var(--hairline-dark)`)}>
                    <span style={css(`display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                      <span style={css(`width:10px;height:10px;border-radius:50%;background:${pg.accent}`)}></span>
                      {bf.tag}
                    </span>
                    <span style={css(`font-family:var(--font-display);font-weight:800;font-size:26px;line-height:1.05;letter-spacing:-.02em`)}>
                      {bf.t}
                    </span>
                    <p style={css(`margin:0;font-size:15px;line-height:1.5;color:rgba(255,255,255,.8)`)}>
                      {bf.b}
                    </p>
                  </div>
                </Fragment>
              ))}
            </div>
          </section>
          {pg.isPillar ? (
            <>
            <section id="roles" data-screen-label="Role crossover" style={css(`padding:clamp(80px,10vw,160px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 0`)}>
              <div data-in-view="0.8">
                <div data-a-l="" style={css(`height:1px;background:var(--hairline-dark)`)}></div>
                <div style={css(`display:flex;flex-direction:column;align-items:flex-start;gap:20px;padding-top:24px`)}>
                  <span style={css(`display:inline-block;overflow:hidden`)}>
                    <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                      Every role
                    </span>
                  </span>
                  <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(30px,4.2vw,80px);line-height:1;letter-spacing:-.02em`)}>
                    How Players, Coaches and Parents use it.
                  </h2>
                </div>
                <div style={css(`display:grid;grid-template-columns:${roleCols};gap:0 clamp(16px,1.0416666667vw,24px);margin-top:clamp(32px,4vw,56px)`)}>
                  {pg.crossover.map((cr, __i) => (
                    <Fragment key={__i}>
                      <C.A href={cr.href} data-a-o="" style={css(`display:flex;flex-direction:column;gap:12px;padding:24px 0 28px;border-top:1px solid var(--hairline-dark)`)}>
                        <span style={css(`display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${cr.color}`)}>
                          {cr.role}
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M7 17L17 7M8 7h9v9" />
                          </svg>
                        </span>
                        <span style={css(`font-size:17px;line-height:1.5;color:rgba(255,255,255,.88)`)}>
                          {cr.t}
                        </span>
                      </C.A>
                    </Fragment>
                  ))}
                </div>
              </div>
            </section>
            </>
          ) : null}
          {pg.isRole ? (
            <>
            <section id="pricing" data-screen-label="Getting started" style={css(`padding:clamp(80px,10vw,160px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 0`)}>
              <div data-in-view="0.8">
                <div data-a-l="" style={css(`height:1px;background:var(--hairline-dark)`)}></div>
                <div style={css(`display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:20px;padding-top:24px`)}>
                  <div style={css(`display:flex;flex-direction:column;gap:20px`)}>
                    <span style={css(`display:inline-block;overflow:hidden;align-self:flex-start`)}>
                      <span data-a-t="" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                        Getting started
                      </span>
                    </span>
                    <h2 data-a-h="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(30px,4.2vw,80px);line-height:1;letter-spacing:-.02em`)}>
                      {pg.priceTitle}
                    </h2>
                  </div>
                  <Link href="/pricing" style={css(`display:inline-flex;align-items:center;min-height:44px;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--su-lime)`)}>
                    [ Compare plans ]
                  </Link>
                </div>
                <div style={css(`display:grid;grid-template-columns:${planCols};gap:clamp(12px,1.0416666667vw,24px);margin-top:clamp(32px,4vw,56px)`)}>
                  {plans.map((pl, __i) => (
                    <Fragment key={__i}>
                      <div data-a-o="" style={css(`position:relative;display:flex;flex-direction:column;gap:18px;padding:clamp(22px,1.9vw,32px);border-radius:20px;border:${pl.border};background:${pl.bg};color:${pl.fg};box-shadow:${pl.shadow};overflow:hidden`)}>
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
                        <div style={css(`display:flex;align-items:baseline;gap:6px;white-space:nowrap`)}>
                          <span style={css(`font-family:var(--font-display);font-weight:800;font-size:clamp(30px,2.6vw,42px);line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums`)}>
                            {pl.price}
                          </span>
                          <span style={css(`font-size:15px;color:${pl.muted}`)}>
                            {pl.per}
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
                        <Link href="/auth/sign-up" style={css(`margin-top:auto;display:flex;justify-content:center;align-items:center;min-height:48px;border-radius:999px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;background:${pl.btnBg};color:${pl.btnFg};border:1px solid ${pl.btnBorder}`)}>
                          {pl.cta}
                        </Link>
                      </div>
                    </Fragment>
                  ))}
                </div>
                <ul style={css(`list-style:none;margin:20px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:10px 28px;font-size:14px;line-height:1.5;color:rgba(255,255,255,.8)`)}>
                  {planFoot.map((ft, __i) => (
                    <Fragment key={__i}>
                      <li style={css(`display:flex;gap:8px;align-items:baseline`)}>
                        <span style={css(`flex:none;width:6px;height:6px;border-radius:50%;background:var(--su-lime);transform:translateY(-2px)`)}></span>
                        {ft}
                      </li>
                    </Fragment>
                  ))}
                </ul>
              </div>
            </section>
            </>
          ) : null}
          <section id="start" data-screen-label="CTA" data-in-view="0.8" style={css(`margin-top:clamp(80px,10vw,160px);background:var(--su-lime);color:var(--su-ink);padding:clamp(64px,8vw,140px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2))`)}>
            <div style={css(`display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:32px clamp(16px,1.0416666667vw,24px);align-items:end`)}>
              <h2 data-a-h="" style={css(`grid-column:${col7};margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(32px,4.8vw,96px);line-height:1;letter-spacing:-.02em`)}>
                {pg.ctaTitle}
              </h2>
              <div style={css(`grid-column:${ctaCol};display:flex;flex-direction:column;gap:16px;align-items:${ctaAlign}`)}>
                <p style={css(`margin:0;font-size:17px;line-height:1.5;max-width:36ch`)}>
                  Free to start. Junior safeguarding on by default.
                </p>
                <Link className="v6hv0" href="/auth/sign-up" style={css(`display:inline-flex;justify-content:center;align-items:center;gap:12px;min-height:56px;padding:0 30px;border-radius:999px;background:var(--su-ink);color:var(--su-white);font-family:var(--font-display);font-weight:800;font-size:17px;width:${ctaW}`)}>
                  Start for free
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C6FF1A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M7 17L17 7M8 7h9v9" />
                  </svg>
                </Link>
              </div>
            </div>
          </section>
          </main>
          <C.SiteFooter  />
        </div>
      </div>
    </>
  );
}
