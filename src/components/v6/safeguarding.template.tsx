/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-explicit-any */
// @ts-nocheck
/* MAINTENANCE: this file began as generated output (dc2tsx.py from SHIFTUP Safeguarding.dc.html). The generator and the .dc.html source are not in this repository, and the committed file has since been edited by hand (V7 phase 1 onwards). Treat it as the maintained source and edit it directly. Do not regenerate it from an external copy of the design without a reviewed diff: that would overwrite the V7 copy and layout. See docs/design-v7/HOMEPAGE_AUDIT.md. */
import { Fragment } from 'react';
import Link from 'next/link';
import { css } from './css';

export function RenderSafeguarding(v: any, C: any) {
  const { items } = v;
  return (
    <>
      <C.SiteNav current="safeguarding" />
      <main id="main">
      <header style={css(`padding:clamp(140px,14vw,200px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2)) clamp(64px,7vw,112px);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:clamp(32px,4vw,64px);align-items:center`)}>
        <div style={css(`display:flex;flex-direction:column;gap:18px`)}>
          <span data-hx="eyebrow" style={css(`align-self:flex-start;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)`)}>
            Safeguarding
          </span>
          <h1 data-hx="title" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(48px,6vw,104px);line-height:1;letter-spacing:-.02em`)}>
            Built for juniors first.
          </h1>
          <p data-hx="sub" style={css(`margin:0;font-size:17px;line-height:1.55;color:rgba(255,255,255,.85);max-width:46ch`)}>
            Safeguarding is on by default from day one. It is always free for parents and clubs.
          </p>
        </div>
        <img data-hx="visual" src="/site/photos/12.webp" alt="Parent and junior cricketer at the club nets in daylight" style={css(`width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:28px;display:block`)} />
      </header>
      <section style={css(`background:#F0E2BE;color:#0A1024;padding:clamp(72px,8vw,140px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2))`)}>
        <span style={css(`font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase`)}>
          Core protections
        </span>
        <h2 data-rv="" style={css(`margin:12px 0 0;font-family:var(--font-display);font-weight:800;font-size:clamp(36px,4.4vw,72px);line-height:1;letter-spacing:-.02em`)}>
          Six protections. All on by default.
        </h2>
        <div style={css(`margin-top:clamp(32px,4vw,56px);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:clamp(12px,1.25vw,24px)`)}>
          {items.map((it, __i) => (
            <Fragment key={__i}>
              <article className="v6hv0" data-rv="" style={css(`display:flex;flex-direction:column;gap:12px;padding:24px;border-radius:20px;background:#FFFFFF;border:1px solid rgba(10,16,36,.12);transition:transform .3s cubic-bezier(.16,1,.3,1)`)}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D0112B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={it.d} />
                </svg>
                <h3 style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:22px;line-height:1.1`)}>
                  {it.t}
                </h3>
                <p style={css(`margin:0;font-size:15px;line-height:1.55;color:rgba(10,16,36,.85)`)}>
                  {it.b}
                </p>
              </article>
            </Fragment>
          ))}
        </div>
      </section>
      <section style={css(`padding:clamp(80px,9vw,150px) max(clamp(20px,5.2083333333vw,64px),calc((100vw - 1200px) / 2));display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:24px`)}>
        <h2 data-rv="" style={css(`margin:0;font-family:var(--font-display);font-weight:800;font-size:clamp(40px,5vw,88px);line-height:1;letter-spacing:-.02em;max-width:14ch`)}>
          Safe from the first session.
        </h2>
        <Link href="/auth/sign-up" style={css(`display:inline-flex;align-items:center;gap:12px;min-height:56px;padding:0 32px;border-radius:999px;background:#C6FF1A;color:#0A1024;font-family:var(--font-display);font-weight:800;font-size:17px`)}>
          Start for free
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
