/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/* AUTO-GENERATED from the v6 design templates by dc2tsx. Do not edit by hand. */
/* eslint-disable */
/* AUTO-GENERATED from the SHIFTUP design (SiteNav.dc.html) by dc2tsx.py. Do not edit by hand: regenerate. */
import { Fragment } from 'react';
import Link from 'next/link';
import { css } from './css';

export function renderNav(v: any, C: any) {
  const { burgerMid, closeAll, closeMenu, menuVis, menuVisDelay, faqColor, faqCur, faqHref, faqMobile, groups, homeHref, menuExp, menuO, menuPE, menuT, narrow, pricingColor, pricingCur, pricingHref, pricingMobile, safetyColor, safetyCur, safetyHref, safetyMobile, scoresColor, scoresCur, scoresHref, scoresMobile, signInHref, startHref, toggleMenu, wide } = v;
  return (
    <>
      <nav data-nav="" aria-label="Main" style={css(`position:fixed;top:1.0416666667vw;left:max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));right:max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));z-index:50;font-family:var(--font-body)`)}>
        <div style={css(`display:flex;align-items:center;justify-content:space-between;gap:20px;padding:max(10px,.9vw) max(10px,.9vw) max(10px,.9vw) max(16px,1.4583333333vw);border-radius:12px;background:rgba(10,16,36,.62);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.12)`)}>
          <C.A href={homeHref} style={css(`display:block;padding:6px 0`)}>
            <img className="v6-logo" src="/brand/logo-horizontal_colour-on-dark.svg" alt="SHIFTUP home" width="158" height="40" style={css(`display:block`)} />
          </C.A>
          {wide ? (
            <>
            <div className="v6-nav-links" style={css(`display:flex;align-items:center;gap:clamp(16px,2vw,32px)`)}>
              {groups.map((gr, __i) => (
                <Fragment key={__i}>
                  <div style={css(`position:relative`)} onMouseEnter={gr.open} onMouseLeave={closeAll} onFocus={gr.focus} onBlur={gr.blur}>
                    <button onClick={gr.toggle} aria-expanded={gr.exp} aria-haspopup="true" style={css(`cursor:pointer;display:flex;align-items:center;gap:6px;min-height:44px;padding:0;background:transparent;border:0;font-family:var(--font-body);font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${gr.fg}`)}>
                      {gr.label}
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transition:transform .25s cubic-bezier(.16,1,.3,1);transform:${gr.rot}`)}>
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                    <div style={css(`position:absolute;top:100%;left:-16px;padding-top:14px;pointer-events:${gr.pe};visibility:${gr.vis};transition:visibility 0s linear ${gr.visDelay}`)}>
                      <div role="menu" style={css(`width:320px;padding:8px;border-radius:14px;background:#121A36;border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 60px -20px rgba(0,0,0,.6);opacity:${gr.o};transform:${gr.t};transition:opacity .25s cubic-bezier(.16,1,.3,1),transform .25s cubic-bezier(.16,1,.3,1)`)}>
                        {gr.items.map((it, __i) => (
                          <Fragment key={__i}>
                            <C.A className="v6hv0" role="menuitem" href={it.href} style={css(`display:flex;gap:12px;align-items:flex-start;padding:12px;border-radius:10px;background:${it.bg}`)}>
                              <span style={css(`flex:none;width:10px;height:10px;border-radius:50%;margin-top:5px;background:${it.color}`)}></span>
                              <span>
                                <span style={css(`display:block;font-size:15px;font-weight:600;color:#FFFFFF`)}>
                                  {it.label}
                                </span>
                                <span style={css(`display:block;font-size:13px;line-height:1.4;color:rgba(255,255,255,.75);margin-top:2px`)}>
                                  {it.desc}
                                </span>
                              </span>
                            </C.A>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                  </div>
                </Fragment>
              ))}
              <C.A href={scoresHref} aria-current={scoresCur} style={css(`display:flex;align-items:center;min-height:44px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${scoresColor}`)}>
                Scores
              </C.A>
              <C.A href={safetyHref} aria-current={safetyCur} style={css(`display:flex;align-items:center;min-height:44px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${safetyColor}`)}>
                Safeguarding
              </C.A>
              <C.A href={pricingHref} aria-current={pricingCur} style={css(`display:flex;align-items:center;min-height:44px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${pricingColor}`)}>
                Pricing
              </C.A>
              <C.A href={faqHref} aria-current={faqCur} style={css(`display:flex;align-items:center;min-height:44px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${faqColor}`)}>
                FAQ
              </C.A>
              <C.A href={signInHref} style={css(`display:flex;align-items:center;min-height:44px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
                Sign in
              </C.A>
              <C.A className="v6hv1" href={startHref} style={css(`display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;background:#C6FF1A;color:#0A1024;font-family:var(--font-display);font-weight:800;font-size:15px`)}>
                Start free
              </C.A>
            </div>
            </>
          ) : null}
          {narrow ? (
            <>
            <button onClick={toggleMenu} aria-expanded={menuExp} aria-label="Menu" style={css(`width:44px;height:44px;border:0;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px`)}>
              <span style={css(`width:5px;height:5px;border-radius:50%;background:#FFFFFF`)}></span>
              <span style={css(`width:5px;height:5px;border-radius:50%;background:#C6FF1A;transition:transform .4s ease;transform:${burgerMid}`)}></span>
              <span style={css(`width:5px;height:5px;border-radius:50%;background:#FFFFFF`)}></span>
            </button>
            </>
          ) : null}
        </div>
        {narrow ? (
          <>
          <div style={css(`position:absolute;top:100%;left:0;right:0;margin-top:8px;max-height:calc(100vh - 120px);overflow-y:auto;padding:8px 16px 16px;border-radius:12px;background:#121A36;border:1px solid rgba(255,255,255,.12);transition:transform .5s cubic-bezier(.16,1,.3,1),opacity .5s cubic-bezier(.16,1,.3,1);transform:${menuT};opacity:${menuO};pointer-events:${menuPE};visibility:${menuVis};transition-property:transform,opacity,visibility;transition-duration:.5s,.5s,0s;transition-delay:0s,0s,${menuVisDelay}`)} aria-hidden={menuVis === 'hidden'}>
            {groups.map((gr, __i) => (
              <Fragment key={__i}>
                <div style={css(`border-bottom:1px solid rgba(255,255,255,.12)`)}>
                  <button onClick={gr.toggle} aria-expanded={gr.exp} style={css(`cursor:pointer;width:100%;display:flex;justify-content:space-between;align-items:center;min-height:52px;padding:0;background:transparent;border:0;color:#FFFFFF;font-family:var(--font-body);font-size:14px;font-weight:600;letter-spacing:.08em;text-transform:uppercase`)}>
                    {gr.label}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#C6FF1A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`transition:transform .25s cubic-bezier(.16,1,.3,1);transform:${gr.rot}`)}>
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  <div style={css(`display:grid;transition:grid-template-rows .3s cubic-bezier(.16,1,.3,1);grid-template-rows:${gr.rows}`)}>
                    <div style={css(`overflow:hidden;visibility:${gr.vis};transition:visibility 0s linear ${gr.visDelay}`)}>
                      {gr.items.map((it, __i) => (
                        <Fragment key={__i}>
                          <C.A href={it.href} onClick={closeMenu} style={css(`display:flex;gap:12px;align-items:center;min-height:48px;padding:6px 0 6px 4px`)}>
                            <span style={css(`flex:none;width:8px;height:8px;border-radius:50%;background:${it.color}`)}></span>
                            <span>
                              <span style={css(`display:block;font-size:15px;font-weight:600;color:#FFFFFF`)}>
                                {it.label}
                              </span>
                              <span style={css(`display:block;font-size:13px;color:rgba(255,255,255,.75)`)}>
                                {it.desc}
                              </span>
                            </span>
                          </C.A>
                        </Fragment>
                      ))}
                      <div style={css(`height:8px`)}></div>
                    </div>
                  </div>
                </div>
              </Fragment>
            ))}
            <C.A href={scoresHref} aria-current={scoresCur} onClick={closeMenu} style={css(`display:flex;align-items:center;min-height:52px;border-bottom:1px solid rgba(255,255,255,.12);color:${scoresMobile};font-size:14px;font-weight:600;letter-spacing:.08em;text-transform:uppercase`)}>
              Scores
            </C.A>
            <C.A href={safetyHref} aria-current={safetyCur} onClick={closeMenu} style={css(`display:flex;align-items:center;min-height:52px;border-bottom:1px solid rgba(255,255,255,.12);color:${safetyMobile};font-size:14px;font-weight:600;letter-spacing:.08em;text-transform:uppercase`)}>
              Safeguarding
            </C.A>
            <C.A href={pricingHref} aria-current={pricingCur} onClick={closeMenu} style={css(`display:flex;align-items:center;min-height:52px;border-bottom:1px solid rgba(255,255,255,.12);color:${pricingMobile};font-size:14px;font-weight:600;letter-spacing:.08em;text-transform:uppercase`)}>
              Pricing
            </C.A>
            <C.A href={faqHref} aria-current={faqCur} onClick={closeMenu} style={css(`display:flex;align-items:center;min-height:52px;border-bottom:1px solid rgba(255,255,255,.12);color:${faqMobile};font-size:14px;font-weight:600;letter-spacing:.08em;text-transform:uppercase`)}>
              FAQ
            </C.A>
            <C.A href={signInHref} onClick={closeMenu} style={css(`display:flex;align-items:center;min-height:52px;color:#FFFFFF;font-size:14px;font-weight:600;letter-spacing:.08em;text-transform:uppercase`)}>
              Sign in
            </C.A>
            <C.A href={startHref} onClick={closeMenu} style={css(`margin-top:8px;display:flex;justify-content:center;align-items:center;min-height:52px;border-radius:999px;background:#C6FF1A;color:#0A1024;font-family:var(--font-display);font-weight:800;font-size:16px`)}>
              Start free
            </C.A>
          </div>
          </>
        ) : null}
      </nav>
    </>
  );
}
