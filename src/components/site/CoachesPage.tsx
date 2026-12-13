import Link from 'next/link';
import { HeroIntro } from '@/components/site/HeroIntro';
import { CoachesShowcase } from '@/components/site/CoachesShowcase';
import { asset, PRICING, type PageContent } from '@/lib/marketing/site-content';

const Arrow = ({ c = 'currentColor' }: { c?: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9" /></svg>
);

/** The v6 Coaches design: hero, cream "week" band, app showcase, benefits, plans and a lime CTA. Nav, footer, logo and motion come from SiteChrome. */
export function CoachesPage({ page }: { page: PageContent }) {
  const cards = PRICING.coaches.cards;
  const foot = PRICING.coaches.foot;
  const pos = (page as PageContent & { photoPos?: string }).photoPos ?? '50% 50%';
  return (
    <>
      <section className="su-hero">
        <HeroIntro
          eyebrow={page.badge}
          accent={page.accent}
          sub={<div style={{ display: 'grid', gap: 28 }}>
            <p className="su-lede">{page.lede}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '16px 28px' }}>
              <Link href="/auth/sign-up" className="su-btn lime su-pill">Start free<span className="su-pill-dot"><Arrow c="#C6FF1A" /></span></Link>
              <a href="#app" className="su-eyebrow su-keep" style={{ color: page.accent, textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>[ See it in the app ]</a>
            </div>
          </div>}
        >
          {page.h1a} <span style={{ color: page.accent }}>{page.h1b}</span>
        </HeroIntro>
        <div className="su-hero-visual">
          <img src={asset(page.photo)} alt={page.photoAlt} className="su-photo su-photo-tall" style={{ objectPosition: pos }} />
        </div>
      </section>

      <section className="su-section su-bleed su-cream" id="how">
        <div className="su-rule su-rule-light" />
        <div className="su-eyebrow su-keep" style={{ color: '#0A1024', marginTop: 24 }}>{page.bandEyebrow}</div>
        <h2 className="su-h2 su-keep su-big" style={{ marginTop: 20 }}>{page.bandTitle}</h2>
        <div className="su-steps" style={{ ['--cols' as string]: page.steps.length }}>
          {page.steps.map((s) => (
            <div key={s.n} className="su-step su-keep">
              <span className="su-eyebrow" style={{ color: '#0A1024' }}>{s.n}</span>
              <span className="su-step-t">{s.t}</span>
              <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: 'rgba(10,16,36,.72)' }}>{s.b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="su-section" id="app" style={{ scrollMarginTop: 96 }}>
        <div className="su-rule" />
        <div className="su-eyebrow su-keep" style={{ marginTop: 24 }}>In the app</div>
        <h2 className="su-h2 su-keep su-big" style={{ marginTop: 20 }}>{page.appTitle}</h2>
        <div style={{ marginTop: 'clamp(40px,5vw,80px)' }}><CoachesShowcase page={page} /></div>
      </section>

      <section className="su-section" id="benefits">
        <div className="su-rule" />
        <div className="su-eyebrow su-keep" style={{ marginTop: 24 }}>{page.benefitsEyebrow}</div>
        <h2 className="su-h2 su-keep su-big" style={{ marginTop: 20 }}>{page.benefitsTitle}</h2>
        <div className="su-benefits">
          {page.benefits.map((b) => (
            <div key={b.t} className="su-card su-keep" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 28, borderRadius: 20 }}>
              {b.tag ? <span className="su-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: page.accent }} />{b.tag}</span> : null}
              <span style={{ fontFamily: 'var(--font-syne), var(--font-inter), system-ui, sans-serif', fontWeight: 800, fontSize: 26, lineHeight: 1.05, letterSpacing: '-.02em' }}>{b.t}</span>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: 'rgba(255,255,255,.8)' }}>{b.b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="su-section" id="pricing">
        <div className="su-rule" />
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, marginTop: 24 }}>
          <div className="su-keep">
            <div className="su-eyebrow">Getting started</div>
            <h2 className="su-h2 su-big" style={{ marginTop: 20 }}>{page.priceTitle}</h2>
          </div>
          <Link href="/pricing" className="su-eyebrow su-keep" style={{ color: '#C6FF1A', textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>[ Compare plans ]</Link>
        </div>
        <div className="su-plans" style={{ ['--cols' as string]: PRICING.coaches.cols }}>
          {cards.map((c) => (
            <div key={c.name} className="su-card su-keep su-plan" style={{ background: c.bg, color: c.fg, border: c.border, boxShadow: c.shadow }}>
              <span style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 3, background: c.bar }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 28, flexWrap: 'wrap' }}>
                <span className="su-eyebrow" style={{ color: c.label, fontWeight: 700 }}>{c.name}</span>
                {c.chip ? <span style={{ display: 'inline-flex', alignItems: 'center', height: 26, padding: '0 10px', borderRadius: 10, background: c.chipBg, color: c.chipFg, fontSize: 12, fontWeight: 700, letterSpacing: '.06em', whiteSpace: 'nowrap' }}>{c.chip}</span> : null}
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, whiteSpace: 'nowrap' }}>
                <span style={{ fontFamily: 'var(--font-syne), var(--font-inter), system-ui, sans-serif', fontWeight: 800, fontSize: 'clamp(30px,2.6vw,42px)', lineHeight: 1, letterSpacing: '-.02em', fontVariantNumeric: 'tabular-nums' }}>{c.price}</span>
                <span style={{ fontSize: 15, color: c.muted }}>{c.per}</span>
              </div>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: c.muted }}>{c.desc}</p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', flex: 1 }}>
                {c.features.map((f) => (
                  <li key={f} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 0', borderTop: `1px solid ${c.line}`, fontSize: 14, lineHeight: 1.45 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={c.check} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', marginTop: 2 }}><path d="M5 12l5 5 9-10" /></svg>{f}
                  </li>
                ))}
              </ul>
              <Link href="/auth/sign-up" className="su-plan-cta" style={{ background: c.btnBg, color: c.btnFg, border: `1px solid ${c.btnBorder}` }}>{c.cta}</Link>
            </div>
          ))}
        </div>
        <ul className="su-keep" style={{ listStyle: 'none', margin: '20px 0 0', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '10px 28px', fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,.8)' }}>
          {foot.map((f) => (<li key={f} style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}><span style={{ flex: 'none', width: 6, height: 6, borderRadius: '50%', background: '#C6FF1A', transform: 'translateY(-2px)' }} />{f}</li>))}
        </ul>
      </section>

      <section className="su-section su-bleed su-limeband" id="start">
        <div className="su-cta-grid">
          <h2 className="su-h2 su-keep su-big" style={{ color: '#0A1024' }}>{page.ctaTitle}</h2>
          <div className="su-keep" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, maxWidth: '36ch', color: '#0A1024' }}>Free to start. Junior safeguarding on by default.</p>
            <Link href="/auth/sign-up" className="su-btn ink su-cta-btn">Start free<Arrow c="#C6FF1A" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
