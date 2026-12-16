// A slot for a short clip filmed with SHIFTUP players and coaches.
// Empty until a real file is attached. No stock footage and no broadcast pictures.

import { Glyph } from '@/components/icons/Glyph';

export function DrillClip({ clip }: { clip: { title: string | null; url: string | null } | null }) {
  const url = clip?.url && /^https:\/\//.test(clip.url) ? clip.url : null;
  return (
    <figure style={{ margin: '12px 0 0', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(198,255,26,0.35)', background: 'rgba(198,255,26,0.06)' }}>
      {url ? (
        <video controls playsInline preload="metadata" src={url} style={{ display: 'block', width: '100%', maxHeight: 360, background: '#0A1024' }}>
          <track kind="captions" />
        </video>
      ) : (
        <div style={{ display: 'grid', placeItems: 'center', gap: 8, minHeight: 160, padding: 20, textAlign: 'center' }}>
          <Glyph e="movie-camera" size={28} />
          <p style={{ margin: 0, fontWeight: 700 }}>Clip slot</p>
          <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.65)', maxWidth: 360 }}>
            {clip?.title || 'A short clip from a SHIFTUP session can be played here.'}
          </p>
        </div>
      )}
    </figure>
  );
}
