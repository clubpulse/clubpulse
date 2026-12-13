import { Glyph } from '@/components/icons/Glyph';
import Link from 'next/link';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About',
  description: 'SHIFTUP helps every grassroots cricketer get better through Player Analysis, Community, Wellness and Academy, with a dashboard for their club.',
};

export default function AboutPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#0A1024', color: '#f0ece4', fontFamily: "'Inter', sans-serif", overflowX: 'hidden' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Inter:wght@300;400;500;600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0 }

        /* Nav */
        .cp-nav { display: flex; align-items: center; justify-content: space-between; max-width: 1200px; margin: 0 auto; padding: 24px 32px }
        .cp-logo { display: flex; align-items: center; gap: 10px; text-decoration: none }
        .cp-logo-mark {width:36px;height:36px;border-radius:8px;background:linear-gradient(145deg,#26330A 0%,#C6FF1A 50%,#D6FF5A 100%);box-shadow:0 0 0 1px rgba(198,255,26,0.25),0 0 16px rgba(198,255,26,0.4);display:grid;place-items:center;}
        .cp-logo-name {font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:18px;} .cp-logo-name .club {color:#f0ece4;} .cp-logo-name .pulse {color:#C6FF1A;}
        .cp-menu { display: flex; align-items: center; gap: 24px }
        .cp-menu a { font-size: 14px; font-weight: 500; color: #fff; text-decoration: none; opacity: 0.55; transition: opacity 0.15s }
        .cp-menu a:hover, .cp-menu a.active { opacity: 1 }
        @media(max-width: 767px) { .cp-menu { display: none } .cp-signin { padding: 9px 10px } .cp-cta-sm { padding: 9px 14px } }
        .cp-nav-ctas { display: flex; align-items: center; gap: 8px }
        .cp-signin { white-space: nowrap; padding: 9px 18px; border-radius: 8px; font-size: 14px; font-weight: 500; color: rgba(240,236,228,0.5); text-decoration: none }
        .cp-cta-sm { white-space: nowrap; padding: 9px 20px; border-radius: 8px; background: #C6FF1A; font-size: 14px; font-weight: 600; color: #0A1024; text-decoration: none }

        /* Page */
        .about-hero { max-width: 780px; margin: 0 auto; padding: 80px 32px 64px; text-align: center }
        .section-tag { font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #EFC84A; margin-bottom: 16px }
        .hero-h { font-family: 'Bricolage Grotesque', sans-serif; font-size: clamp(32px, 5vw, 58px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.05; color: #f0ece4; margin-bottom: 20px }
        .hero-h em { font-style: normal; color: #C6FF1A }
        .hero-sub { font-size: 17px; color: rgba(240,236,228,0.45); line-height: 1.7; max-width: 580px; margin: 0 auto }

        /* Story */
        .story-wrap { max-width: 720px; margin: 0 auto; padding: 0 32px 80px }
        .story-block { margin-bottom: 52px }
        .story-h { font-family: 'Bricolage Grotesque', sans-serif; font-size: 22px; font-weight: 800; color: #f0ece4; letter-spacing: -0.02em; margin-bottom: 14px }
        .story-p { font-size: 16px; color: rgba(240,236,228,0.55); line-height: 1.8 }
        .story-p + .story-p { margin-top: 14px }

        /* Pull quote */
        .pull-quote { border-left: 3px solid #C6FF1A; padding: 20px 24px; margin: 40px 0; background: rgba(198,255,26,0.05); border-radius: 0 10px 10px 0 }
        .pull-quote p { font-family: 'Bricolage Grotesque', sans-serif; font-size: 20px; font-weight: 700; color: #f0ece4; line-height: 1.45; letter-spacing: -0.01em }
        .pull-quote cite { display: block; margin-top: 10px; font-size: 13px; color: rgba(240,236,228,0.35); font-style: normal }

        /* Values */
        .values-section { background: #0A1024; border-top: 1px solid rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.05); padding: 80px 32px }
        .values-inner { max-width: 1100px; margin: 0 auto }
        .values-h { font-family: 'Bricolage Grotesque', sans-serif; font-size: clamp(24px, 3vw, 36px); font-weight: 800; color: #f0ece4; letter-spacing: -0.025em; margin-bottom: 48px; text-align: center }
        .values-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px }
        @media(max-width: 767px) { .values-grid { grid-template-columns: 1fr } }
        .value-card { background: #111; border: 1px solid rgba(255,255,255,0.07); border-radius: 16px; padding: 28px 24px }
        .value-icon { font-size: 28px; margin-bottom: 14px }
        .value-title { font-family: 'Bricolage Grotesque', sans-serif; font-size: 17px; font-weight: 700; color: #f0ece4; margin-bottom: 10px }
        .value-desc { font-size: 14px; color: rgba(240,236,228,0.4); line-height: 1.65 }

        /* Team / origin */
        .origin-section { max-width: 1100px; margin: 0 auto; padding: 80px 32px }
        .origin-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center }
        @media(max-width: 767px) { .origin-grid { grid-template-columns: 1fr } }
        .origin-text h2 { font-family: 'Bricolage Grotesque', sans-serif; font-size: clamp(24px, 3vw, 36px); font-weight: 800; color: #f0ece4; letter-spacing: -0.025em; margin-bottom: 16px }
        .origin-text p { font-size: 15px; color: rgba(240,236,228,0.45); line-height: 1.8; margin-bottom: 14px }
        .stat-cluster { display: flex; flex-direction: column; gap: 16px }
        .stat-row { background: #111936; border: 1px solid rgba(255,255,255,0.07); border-radius: 14px; padding: 20px 22px; display: flex; align-items: center; gap: 16px }
        .stat-val { font-family: 'Bricolage Grotesque', sans-serif; font-size: 36px; font-weight: 800; color: #EFC84A; letter-spacing: -0.02em; min-width: 80px }
        .stat-desc { font-size: 13px; color: rgba(240,236,228,0.4); line-height: 1.5 }

        /* CTA */
        .cta-section { background: #111936; border-top: 1px solid rgba(255,255,255,0.05); padding: 80px 32px; text-align: center }
        .cta-h { line-height: 1.15; font-family: 'Bricolage Grotesque', sans-serif; font-size: clamp(26px, 3.5vw, 42px); font-weight: 800; color: #f0ece4; letter-spacing: -0.025em; margin-bottom: 14px }
        .cta-sub { font-size: 16px; color: rgba(240,236,228,0.4); max-width: 480px; margin: 0 auto 32px }
        .cta-btns { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap }
        .btn-primary { display: inline-flex; align-items: center; gap: 6px; padding: 14px 28px; background: #C6FF1A; color: #0A1024; border-radius: 10px; font-size: 15px; font-weight: 600; text-decoration: none; transition: opacity 0.15s }
        .btn-primary:hover { opacity: 0.88 }
        .btn-ghost { display: inline-flex; align-items: center; padding: 14px 28px; border: 1px solid rgba(255,255,255,0.1); color: rgba(240,236,228,0.65); border-radius: 10px; font-size: 15px; font-weight: 500; text-decoration: none; transition: border-color 0.15s }
        .btn-ghost:hover { border-color: rgba(255,255,255,0.25) }

        /* Footer */
        .footer { border-top: 1px solid rgba(255,255,255,0.05); padding: 28px 32px; display: flex; align-items: center; justify-content: space-between; max-width: 1200px; margin: 0 auto; flex-wrap: wrap; gap: 12px }
        .footer-copy { font-size: 13px; color: rgba(240,236,228,0.2) }
        .footer-links { display: flex; gap: 20px }
        .footer-links a { font-size: 13px; color: rgba(240,236,228,0.25); text-decoration: none; transition: color 0.15s }
        .footer-links a:hover { color: rgba(240,236,228,0.6) }
      `}</style>

      {/* ── Nav ── */}
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(8,8,8,0.94)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <MarketingNav />
      </header>

      {/* ── Hero ── */}
      <section className="about-hero">
        <p className="section-tag">About SHIFTUP</p>
        <h1 className="hero-h">Made by people who play on Saturdays.</h1>
        <p className="hero-sub">SHIFTUP gives every player four pillars to get better with: Player Analysis, Community, Wellness and Academy. Clubs get a dashboard to look after all four for their players. Scores are earned by taking part.</p>
        <p style={{ marginTop: 14 }}><Link href="/our-story" style={{ color: '#EFC84A', textDecoration: 'none', fontWeight: 600, fontSize: 15 }}>Read our story →</Link></p>
      </section>

      {/* ── Values ── */}
      <section className="values-section">
        <div className="values-inner">
          <h2 className="values-h">What we believe</h2>
          <div className="values-grid">
            {[
              { icon: '🏏', title: 'Cricket first', desc: 'Before we build anything we ask one thing: does it make playing or running cricket easier? If not, it waits.' },
              { icon: '🌱', title: 'Small clubs first', desc: 'We build for the club with 40 members and one person running the admin, not for the county academies that already have full-time staff.' },
              { icon: '🤝', title: 'Listening to clubs', desc: 'We are talking to clubs now, and what they tell us decides what we build next.' },
              { icon: '⚡', title: 'Actually useful', desc: 'If a feature does not save someone some time, it does not ship.' },
              { icon: '🔒', title: 'Privacy by default', desc: 'Your club’s data belongs to your club. We do not sell it.' },
              { icon: '💷', title: 'Plain pricing', desc: 'Club plans from £29.99 a month, set up with you. Players start on Free (£0).' },
            ].map(v => (
              <div key={v.title} className="value-card">
                <div className="value-icon"><Glyph e={v.icon} /></div>
                <h3 className="value-title">{v.title}</h3>
                <p className="value-desc">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="cta-section">
        <h2 className="cta-h">Want SHIFTUP at your club?</h2>
        <p className="cta-sub">We set clubs up one at a time. Tell us how yours runs today and we will show you how SHIFTUP would fit.</p>
        <div className="cta-btns">
          <Link href="/contact" className="btn-primary">Talk to us →</Link>
          <Link href="/for-players" className="btn-ghost">See the four pillars</Link>
        </div>
      </section>

      {/* ── Footer ── */}
        <MarketingFooter />
    </div>
  );
}
