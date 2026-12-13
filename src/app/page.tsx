import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site/SiteChrome';
import { Glyph } from '@/components/icons/Glyph';
import { HeroIntro } from '@/components/site/HeroIntro';
import { Marquee } from '@/components/magic';
import { MagicCard } from '@/components/magic/MagicCard';
import { NumberTicker } from '@/components/magic/NumberTicker';
import { FOR_CLUBS_HREF, PILLAR_LINKS, ROLE_LINKS } from '@/lib/marketing/routes';

export const metadata: Metadata = {
  title: 'SHIFTUP: From Grassroots to Greatness',
  description: 'Analysis, learning, wellbeing and community in one connected platform. Film one net session, get one clear fix. Free to start.',
};

const STEPS = [
  ['Step 01', 'Film', 'Prop your phone up at the nets and record one session.'],
  ['Step 02', 'Analyse', 'See your action and ball path, boiled down to one priority fix.'],
  ['Step 03', 'Improve', 'Work the fix with short drills and quick wellness check-ins.'],
  ['Step 04', 'Earn Scores', 'Every role earns and redeems Scores. 500 Scores = £1.'],
];
const STEP_ICONS = ['🎥', '🔍', '📈', '🪙'];
const PILLAR_ICONS: Record<string, string> = { analysis: '🎯', academy: '📚', wellness: '🧡', community: '🤝' };
const PILLARS = [
  { ...PILLAR_LINKS[0], color: '#FBBF24', photo: '/site/photos/02.webp', alt: 'Bowler at release in a floodlit net', body: 'Turn performance information into one clear fix.' },
  { ...PILLAR_LINKS[1], color: '#2DD4BF', photo: '/site/photos/03.webp', alt: 'Cricket ball beside training cones', body: 'Short drill plans matched to your fix.' },
  { ...PILLAR_LINKS[2], color: '#F472B6', photo: '/site/photos/04.webp', alt: 'Player taping a bat handle', body: 'Quick check-ins on sleep, soreness and energy.' },
  { ...PILLAR_LINKS[3], color: '#60A5FA', photo: '/site/photos/05.webp', alt: 'Players walking out at sunset with kit bags', body: 'Share progress with cricket people. U-18 spaces are age-banded and parent controlled.' },
];
const STATS: Array<[number, string, string]> = [
  [4, 'Pillars', 'Analysis, Academy, Wellness and Community in one place.'],
  [3, 'Role apps', 'Players, coaches and parents each get their own view.'],
  [500, 'Scores = £1', 'Every role earns and redeems Scores.'],
];
const PROOF = [
  'Film one net session', 'Get one clear fix', 'Safeguarding on by default', 'Free to start',
  'U-18 spaces are age-banded and parent controlled', 'Coach AI available today', '500 Scores = £1', 'Built for grassroots cricket',
];
const STATUS = [
  ['Live now', '#C6FF1A', 'Four pillars and Coach AI', 'Analysis, Academy, Wellness, Community and Coach AI are available today.'],
  ['In development', '#FBBF24', 'Net Lab', 'Pitch maps for every delivery in your net session.'],
  ['Coming soon', '#F0E2BE', 'Club plans', 'For clubs and academies, from £29.99/mo.'],
  ['Built for the future', '#FFFFFF', 'Starting with cricket', 'SHIFTUP is designed to grow across more sports over time. Cricket is the sport supported today.'],
];

export default function HomePage() {
  return (
    <SiteChrome>
      <section className="su-hero" id="top">
        <HeroIntro
          eyebrow="From Grassroots to Greatness"
          accent="#C6FF1A"
          sub={
            <div style={{ display: 'grid', gap: 24 }}>
              <p className="su-lede">Every athlete has a journey. Make yours count. SHIFTUP brings analysis, learning, wellbeing and community together in one connected platform.</p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <Link href="/auth/sign-up" className="su-btn lime">Start free</Link>
                <Link href={FOR_CLUBS_HREF} className="su-btn ghost" style={{ letterSpacing: '.08em', fontSize: 13 }}>CLUB PLANS ↗</Link>
              </div>
              <span className="su-keep" style={{ fontSize: 13, color: 'rgba(255,255,255,.8)' }}>Free to start. Safeguarding on by default.</span>
            </div>
          }
        >
          Greatness starts <span style={{ color: '#C6FF1A' }}>here.</span>
        </HeroIntro>
        {/* Last child of the hero: it keeps the entrance, then floats. The glow sits on the ball in the photo. */}
        <div className="su-hero-visual">
          <img src="/site/photos/01.webp" alt="Floodlit cricket net at dusk with a ball in flight" className="su-photo" />
          <span className="su-ball-glow" aria-hidden="true" />
        </div>
      </section>

      <section className="su-section su-keep" aria-label="At a glance">
        <div className="su-grid">
          {STATS.map(([n, label, note], i) => (
            <MagicCard key={label} index={i} className="su-stat">
              <div className="su-stat-n"><NumberTicker value={n} duration={1400} /></div>
              <h3 className="su-keep" style={{ fontSize: 20, marginTop: 4 }}>{label}</h3>
              <p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 14, lineHeight: 1.5 }}>{note}</p>
            </MagicCard>
          ))}
        </div>
      </section>

      <div className="su-marquee" role="region" aria-label="What SHIFTUP is about">
        <Marquee duration={40} gap={40}>
          {PROOF.map((t) => (
            <span key={t} className="su-marquee-item">
              <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#C6FF1A" /></svg>
              {t}
            </span>
          ))}
        </Marquee>
      </div>

      <section className="su-section" id="how">
        <div className="su-eyebrow">01 · How it works</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>One clip. One plan.</h2>
        <p className="su-lede" style={{ marginTop: 12 }}>Film one net session on your phone and get one clear fix to work on before your next match. No complicated setup, no wall of numbers.</p>
        <div className="su-grid" style={{ marginTop: 32 }}>
          {STEPS.map(([n, t, b], i) => (
            <div key={n} className="su-card">
              <span className="su-icon" aria-hidden="true"><Glyph e={STEP_ICONS[i]} size="1em" /></span>
              <div className="su-eyebrow su-keep" style={{ color: '#C6FF1A' }}>{n}</div>
              <h3 className="su-keep" style={{ fontSize: 24, marginTop: 8 }}>{t}</h3>
              <p style={{ margin: '10px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15, lineHeight: 1.55 }}>{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="su-section" id="pillars">
        <div className="su-eyebrow">02 · Four pillars</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>Train the whole cricketer.</h2>
        <div className="su-grid" style={{ marginTop: 32 }}>
          {PILLARS.map((p) => (
            <Link key={p.key} href={p.href} className="su-card" style={{ padding: 0, overflow: 'hidden', textDecoration: 'none', color: '#fff', display: 'flex', flexDirection: 'column' }}>
              <img src={p.photo} alt={p.alt} style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} />
              <div style={{ padding: 20 }}>
                <span className="su-icon" aria-hidden="true"><Glyph e={PILLAR_ICONS[p.key]} size="1em" colour={p.color} /></span>
                <h3 className="su-keep" style={{ fontSize: 22, color: p.color }}>{p.label}</h3>
                <b className="su-keep" style={{ display: 'block', marginTop: 6 }}>{p.note}</b>
                <p style={{ margin: '8px 0 0', fontSize: 14, color: 'rgba(255,255,255,.85)', lineHeight: 1.5 }}>{p.body}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="su-section" id="roles">
        <div className="su-eyebrow">03 · The app</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>One app. Built for your role.</h2>
        <div className="su-grid" style={{ marginTop: 32 }}>
          {ROLE_LINKS.map((r) => (
            <Link key={r.key} href={r.href} className="su-card su-keep" style={{ textDecoration: 'none', color: '#fff' }}>
              <h3 style={{ fontSize: 24 }}>{r.label}</h3>
              <p style={{ margin: '8px 0 14px', color: 'rgba(255,255,255,.85)' }}>{r.note}</p>
              <span style={{ color: '#C6FF1A', fontWeight: 700 }}>See the {r.label.toLowerCase()} app →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="su-section" id="roadmap">
        <div className="su-eyebrow">04 · Where we are</div>
        <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>Honest about what is built.</h2>
        <div className="su-grid" style={{ marginTop: 32 }}>
          {STATUS.map(([s, c, t, b]) => (
            <div key={t} className="su-card">
              <div className="su-eyebrow su-keep" style={{ color: c }}>{s}</div>
              <h3 className="su-keep" style={{ fontSize: 22, marginTop: 8 }}>{t}</h3>
              <p style={{ margin: '10px 0 0', color: 'rgba(255,255,255,.85)', fontSize: 15, lineHeight: 1.55 }}>{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="su-section su-center" style={{ textAlign: 'center' }}>
        <h2 className="su-h2">Your next net session starts here.</h2>
        <p className="su-lede" style={{ margin: '12px auto 0', textAlign: 'center' }}>Film it, get your one fix, and walk out to the middle with a plan. Free to start.</p>
        <div style={{ marginTop: 24 }}><Link href="/auth/sign-up" className="su-btn lime">Start free</Link></div>
      </section>
    </SiteChrome>
  );
}
