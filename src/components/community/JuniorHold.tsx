// What an under-18 sees if they open Community directly. Feed and Net Challenges stay hidden.

import { Glyph } from '@/components/icons/Glyph';
import { ShareParentButton } from '@/components/community/ShareParentButton';

const DISPLAY = "var(--font-syne), 'Barlow Condensed', sans-serif";

export function JuniorHold() {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '8px 0 24px', fontFamily: "'Inter', sans-serif", ['--mg-from' as string]: '#C6FF1A', ['--mg-to' as string]: '#93C5FD' }}>
      <section className="mg-hero mg-in" style={{ padding: '28px 24px' }}>
        <div className="mg-dots" aria-hidden />
        <div className="mg-beam" aria-hidden />
        <Glyph e="lock" size={42} motion="wiggle" />
        <p style={{ margin: '16px 0 0', fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#C6FF1A' }}>Senior spaces</p>
        <h1 style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', lineHeight: 1.05, margin: '8px 0 12px', color: '#fff' }}>The senior Community is not open to junior accounts</h1>
        <p style={{ margin: 0, maxWidth: 520, fontSize: 16, lineHeight: 1.55, color: 'rgba(255,255,255,0.74)' }}>
          You can share your progress with a parent instead. Feed and Net Challenges open once you are 18.
        </p>
        <ShareParentButton />
      </section>
    </div>
  );
}
