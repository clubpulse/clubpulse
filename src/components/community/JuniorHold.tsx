// What an under-18 sees if they open Community directly. Feed and Net Challenges stay hidden.

import { Glyph } from '@/components/icons/Glyph';
import { ShareParentButton } from '@/components/community/ShareParentButton';

const DISPLAY = "var(--font-syne), 'Barlow Condensed', sans-serif";

export function JuniorHold() {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '8px 0 24px', fontFamily: "'Inter', sans-serif" }}>
      <section style={{ padding: '28px 24px', background: '#ffffff', color: '#101211', borderLeft: '3px solid #60A5FA', boxShadow: 'inset 0 0 0 1px rgba(16,18,17,0.12)' }}>
        <Glyph e="lock" size={42} motion="none" colour="#10251E" />
        <p style={{ margin: '16px 0 0', fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#10251E' }}>Senior spaces</p>
        <h1 style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', lineHeight: 1.05, margin: '8px 0 12px', color: '#101211' }}>The senior Community is not open to junior accounts</h1>
        <p style={{ margin: 0, maxWidth: 520, fontSize: 16, lineHeight: 1.55, color: '#3d4440' }}>
          You can share your progress with a parent instead. Feed and Net Challenges open once you are 18.
        </p>
        <ShareParentButton />
      </section>
    </div>
  );
}
