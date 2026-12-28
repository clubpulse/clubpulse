/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/* eslint-disable */
/* MAINTENANCE: this file began as generated output (dc2tsx.py from SiteFooter.dc.html). The generator and the .dc.html source are not in this repository, and the committed file has since been edited by hand (V7 phase 1 onwards). Treat it as the maintained source and edit it directly. Do not regenerate it from an external copy of the design without a reviewed diff: that would overwrite the V7 copy and layout. See docs/design-v7/HOMEPAGE_AUDIT.md. */
import { Fragment } from 'react';
import Link from 'next/link';
import { css } from './css';

export function renderFooter(v: any, C: any) {
  const { cols, homeHref, physics } = v;
  return (
    <>
      <footer data-screen-label="Footer" style={css(`position:relative;z-index:3;background:#0A1024;border-top:1px solid rgba(255,255,255,.12);font-family:var(--font-body);color:#FFFFFF`)}>
        {physics ? (
          <>
          <div style={css(`position:relative;height:100vh`)}>
            <canvas data-physics="" aria-hidden="true" style={css(`position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab`)}></canvas>
            <div style={css(`position:absolute;left:max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));top:clamp(40px,5vw,96px);font-size:12px;font-weight:600;letter-spacing:.02em;color:rgba(255,255,255,.8);pointer-events:none`)}>
              From Grassroots to Greatness
            </div>
          </div>
          </>
        ) : null}
        <div style={css(`padding:clamp(48px,4vw,80px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) 32px;border-top:1px solid rgba(255,255,255,.12)`)}>
          <div style={css(`display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:32px 24px`)}>
            <div style={css(`display:flex;flex-direction:column;gap:16px;align-items:flex-start`)}>
              <C.A href={homeHref} style={css(`display:block;padding:12px 12px 12px 0`)}>
                <img className="v6-logo" src="/brand/logo-horizontal_colour-on-dark.svg" alt="SHIFTUP home" width="158" height="40" style={css(`display:block`)} />
              </C.A>
              <span style={css(`font-size:14px;line-height:1.5;color:rgba(255,255,255,.75);max-width:28ch`)}>
                From Grassroots to Greatness. Starting with cricket.
              </span>
            </div>
            {cols.map((c, __i) => (
              <Fragment key={__i}>
                <div style={css(`display:flex;flex-direction:column;gap:12px`)}>
                  <span style={css(`font-size:12px;font-weight:600;letter-spacing:.02em;color:rgba(255,255,255,.75)`)}>
                    {c.h}
                  </span>
                  {c.links.map((l, __i) => (
                    <Fragment key={__i}>
                      <C.A className="v6-foot-link" href={l.href} style={css(`font-size:15px;min-height:28px;display:flex;align-items:center`)}>
                        {l.t}
                      </C.A>
                    </Fragment>
                  ))}
                </div>
              </Fragment>
            ))}
          </div>
          <div style={css(`margin-top:64px;padding-top:24px;border-top:1px solid rgba(255,255,255,.12);display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;font-size:12px;color:rgba(255,255,255,.75)`)}>
            <span>
              © 2026 SHIFTUP · shiftup.club
            </span>
            <span style={css('display:inline-flex;flex-wrap:wrap;gap:6px 20px')}>
              <a href="/privacy" style={css('color:inherit;text-decoration:underline;text-underline-offset:3px;display:inline-flex;align-items:center;min-height:32px')}>Privacy</a>
              <a href="/terms" style={css('color:inherit;text-decoration:underline;text-underline-offset:3px;display:inline-flex;align-items:center;min-height:32px')}>Terms</a>
              <a href="/contact" style={css('color:inherit;text-decoration:underline;text-underline-offset:3px;display:inline-flex;align-items:center;min-height:32px')}>Contact</a>
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
