// A coming-soon panel for Feed or Net Challenges while COMMUNITY_ENABLED is off.
// It does not load posts, scores, or any Community API.

import { Glyph } from '@/components/icons/Glyph';

const DISPLAY = "var(--font-syne), 'Barlow Condensed', sans-serif";

const COPY = {
  feed: {
    icon: 'speech-balloon',
    title: 'Feed',
    body: 'Before and after posts from training will show here. The network is not open yet, so there is nothing to read or post.',
  },
  challenges: {
    icon: 'direct-hit',
    title: 'Net Challenges',
    body: 'This week\'s net challenges, for senior players, will show here. Nothing to enter until the network opens.',
  },
} as const;

export function ComingSoon({ kind }: { kind: keyof typeof COPY }) {
  const copy = COPY[kind];
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '8px 0 24px', fontFamily: "'Inter', sans-serif", ['--mg-from' as string]: '#C6FF1A', ['--mg-to' as string]: '#C6FF1A' }}>
      <section className="mg-hero mg-in" style={{ padding: '28px 24px' }}>
        <div className="mg-dots" aria-hidden />
        <div className="mg-beam" aria-hidden />
        <Glyph e={copy.icon} size={42} colour="#94A3B8" motion="none" />
        <p style={{ margin: '16px 0 0', fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#C6FF1A' }}>Opens soon</p>
        <h1 style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', lineHeight: 1.05, margin: '8px 0 12px', color: '#fff' }}>{copy.title}</h1>
        <p style={{ margin: 0, maxWidth: 520, fontSize: 16, lineHeight: 1.55, color: 'rgba(255,255,255,0.74)' }}>{copy.body}</p>
      </section>
    </div>
  );
}
