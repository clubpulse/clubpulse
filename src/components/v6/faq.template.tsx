/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-explicit-any */
// @ts-nocheck
/* MAINTENANCE: this file began as generated output (dc2tsx.py from SHIFTUP FAQ.dc.html). The generator and the .dc.html source are not in this repository, and the committed file has since been edited by hand (V7 phase 1 onwards). Treat it as the maintained source and edit it directly. Do not regenerate it from an external copy of the design without a reviewed diff: that would overwrite the V7 copy and layout. See docs/design-v7/HOMEPAGE_AUDIT.md. */
import { Fragment } from 'react';
import Link from 'next/link';
import { css } from './css';

export function RenderFAQ(v: any, C: any) {
  const { groups } = v;
  return (
    <>
      <C.SiteNav current="faq" />
      <main style={css(`padding:clamp(140px,14vw,200px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) clamp(64px,7vw,112px)`)}>
        <span data-hx="eyebrow" style={css(`display:inline-block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
          FAQ
        </span>
        <h1 data-hx="title" style={css(`margin:14px 0 0;font-family:var(--font-display);font-weight:800;font-size:clamp(48px,6vw,104px);line-height:1;letter-spacing:-.02em`)}>
          Good questions.
        </h1>
        <div style={css(`margin-top:clamp(40px,5vw,72px);display:flex;flex-direction:column;gap:clamp(40px,4vw,64px)`)}>
          {groups.map((g, __i) => (
            <Fragment key={__i}>
              <section data-rv="" style={css(`display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px clamp(24px,4vw,64px);align-items:start`)}>
                <h2 style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(24px,2.2vw,32px);line-height:1.1`)}>
                  {g.title}
                </h2>
                <div style={css(`grid-column:span 2;min-width:min(100%,520px);display:flex;flex-direction:column;border-top:1px solid rgba(255,255,255,.12)`)}>
                  {g.qs.map((q, __i) => (
                    <Fragment key={__i}>
                      <div style={css(`border-bottom:1px solid rgba(255,255,255,.12)`)}>
                        <button aria-expanded={q.openStr} onClick={q.go} style={css(`cursor:pointer;width:100%;display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:64px;padding:12px 0;border:0;background:transparent;color:#FFFFFF;font-size:17px;font-weight:600;text-align:left`)}>
                          <span>
                            {q.q}
                          </span>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={q.c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css(`flex:none;transform:rotate(${q.rot});transition:transform .45s cubic-bezier(.16,1,.3,1)`)}>
                            <path d="M6 9l6 6 6-6" />
                          </svg>
                        </button>
                        <div style={css(`display:grid;grid-template-rows:${q.rows};transition:grid-template-rows .45s cubic-bezier(.16,1,.3,1)`)}>
                          <div style={css(`overflow:hidden`)}>
                            <p style={css(`margin:0;padding:0 0 20px;font-size:15px;line-height:1.6;color:rgba(255,255,255,.85);max-width:68ch`)}>
                              {q.a}
                            </p>
                          </div>
                        </div>
                      </div>
                    </Fragment>
                  ))}
                </div>
              </section>
            </Fragment>
          ))}
        </div>
      </main>
      <section style={css(`padding:clamp(64px,7vw,120px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));border-top:1px solid rgba(255,255,255,.12);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:24px`)}>
        <h2 data-rv="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(40px,5vw,88px);line-height:1;letter-spacing:-.02em;max-width:14ch`)}>
          Ready when you are.
        </h2>
        <Link href="/auth/sign-up" style={css(`display:inline-flex;align-items:center;gap:12px;min-height:56px;padding:0 32px;border-radius:999px;background:#C6FF1A;color:#0A1024;font-family:var(--font-display);font-weight:800;font-size:17px`)}>
          Start for free
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17L17 7M8 7h9v9" />
          </svg>
        </Link>
      </section>
      <C.SiteFooter  />
    </>
  );
}
