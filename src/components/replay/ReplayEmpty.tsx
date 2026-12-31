'use client';

// The calm empty state for the 3D replay: shown whenever no saved clip is good enough, so a broken figure is never drawn.

import { Glyph } from '@/components/icons/Glyph';
import { EMPTY_BODY, EMPTY_TITLE } from '@/lib/replay/clip';

export function ReplayEmpty({ onGuide }: { onGuide: () => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10, padding: 24, borderRadius: 4, background: '#ffffff', border: '1px solid rgba(16,18,17,.12)' }}>
      <span aria-hidden style={{ display: 'inline-flex', width: 44, height: 44, borderRadius: 4, alignItems: 'center', justifyContent: 'center', background: '#F0E2BE' }}><Glyph e="movie-camera" size={24} colour="#0A1024" /></span>
      <h2 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 22, letterSpacing: '-0.02em', color: '#0A1024' }}>{EMPTY_TITLE}</h2>
      <p style={{ margin: 0, maxWidth: 520, color: '#3d4440', lineHeight: 1.5 }}>{EMPTY_BODY}</p>
      <button type="button" onClick={onGuide} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 20px', borderRadius: 999, border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 800, cursor: 'pointer' }}>How to film</button>
    </div>
  );
}
