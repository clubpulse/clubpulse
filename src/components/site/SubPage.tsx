import Link from 'next/link';
import { HeroIntro } from '@/components/site/HeroIntro';
import { PhoneMock } from '@/components/site/PhoneMock';
import { asset, crossHref, PRICING, type PageContent } from '@/lib/marketing/site-content';
import { AnalysisExtras } from '@/components/site/AnalysisExtras';

/** One template for every pillar and role page, driven by the v6 design copy. */
export function SubPage({ slug, page }: { slug: string; page: PageContent }) {
  const role = page.priceRole as keyof typeof PRICING | undefined;
  const cards = role ? PRICING[role].cards : [];
  return (
    <>
      <section className="su-hero">
        <HeroIntro
          eyebrow={page.badge}
          accent={page.accent}
          sub={<div style={{ display: 'grid', gap: 24 }}>
            <p className="su-lede">{page.lede}</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link href="/auth/sign-up" className="su-btn lime">Start free</Link>
              <Link href="/pricing" className="su-btn ghost">See pricing</Link>
            </div>
          </div>}
        >
          {page.h1a} <span style={{ color: page.accent }}>{page.h1b}</span>
        </HeroIntro>
        <img src={asset(page.photo)} alt={page.photoAlt} className="su-photo" />
      </section>

      {slug === 'analysis' ? <AnalysisExtras /> : null}

      <section className="su-section">
        <div className="su-eyebrow">{page.bandEyebrow}</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>{page.bandTitle}</h2>
        <div className="su-grid" style={{ marginTop: 32 }}>
          {page.steps.map((s) => (
            <div key={s.n} className="su-card">
              <div className="su-eyebrow" style={{ color: page.accent }}>{s.n}</div>
              <h3 style={{ fontSize: 22, marginTop: 8 }} className="su-keep">{s.t}</h3>
              <p style={{ margin: '10px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15, lineHeight: 1.55 }}>{s.b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="su-section">
        <h2 className="su-h2 su-keep">{page.appTitle}</h2>
        <div style={{ marginTop: 32 }}><PhoneMock page={page} /></div>
      </section>

      {page.safety ? (
        <section className="su-section">
          <div className="su-card" style={{ background: '#F0E2BE', color: '#0A1024', borderColor: '#F0E2BE' }}>
            <h2 className="su-h2 su-keep">{page.safetyTitle}</h2>
            <p style={{ margin: '14px 0 0', fontSize: 16, lineHeight: 1.6, maxWidth: '70ch' }}>{page.safetyBody}</p>
          </div>
        </section>
      ) : null}

      <section className="su-section">
        <div className="su-eyebrow">{page.benefitsEyebrow}</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>{page.benefitsTitle}</h2>
        <div className="su-grid" style={{ marginTop: 32 }}>
          {page.benefits.map((b) => (
            <div key={b.t} className="su-card">
              {b.tag ? <div className="su-eyebrow su-keep" style={{ color: page.accent }}>{b.tag}</div> : null}
              <h3 style={{ fontSize: 20, marginTop: b.tag ? 8 : 0 }} className="su-keep">{b.t}</h3>
              <p style={{ margin: '10px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15, lineHeight: 1.55 }}>{b.b}</p>
            </div>
          ))}
        </div>
      </section>

      {cards.length ? (
        <section className="su-section">
          <h2 className="su-h2 su-keep">{page.priceTitle}</h2>
          <div className="su-grid" style={{ marginTop: 32 }}>
            {cards.map((c) => (
              <div key={c.name} className="su-card su-keep" style={{ background: c.bg, color: c.fg, border: c.border }}>
                <b style={{ fontSize: 18 }}>{c.name}</b>
                <div style={{ marginTop: 8 }}><span style={{ fontSize: 36, fontFamily: 'var(--font-syne)', fontWeight: 800 }}>{c.price}</span> <span style={{ color: c.muted }}>{c.per}</span></div>
                <p style={{ color: c.muted, fontSize: 14, margin: '8px 0 0' }}>{c.desc}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 20 }}><Link href="/pricing" className="su-btn ghost">Compare every plan</Link></div>
        </section>
      ) : null}

      {page.crossover?.length ? (
        <section className="su-section">
          <h2 className="su-h2 su-keep">Works with the rest of SHIFTUP.</h2>
          <div className="su-grid" style={{ marginTop: 24 }}>
            {page.crossover.map((c) => (
              <Link key={c.role} href={crossHref(c.href)} className="su-card su-keep" style={{ textDecoration: 'none', color: '#fff' }}>
                <b style={{ color: c.color, fontSize: 18 }}>{c.role}</b>
                <p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 14 }}>{c.t}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="su-section su-center" style={{ textAlign: 'center' }}>
        <h2 className="su-h2">{page.ctaTitle}</h2>
        <div style={{ marginTop: 24 }}><Link href="/auth/sign-up" className="su-btn lime">Start free</Link></div>
      </section>
    </>
  );
}
