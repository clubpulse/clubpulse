// A short clip filmed with SHIFTUP players and coaches. Nothing is drawn until a real https file is attached:
// no placeholder box, no stock footage and no broadcast pictures.

export function DrillClip({ clip }: { clip: { title: string | null; url: string | null } | null }) {
  const url = clip?.url && /^https:\/\//.test(clip.url) ? clip.url : null;
  if (!url) return null;
  return (
    <figure style={{ margin: '14px 0 0', borderRadius: 0, overflow: 'hidden', border: '1px solid rgba(16,18,17,0.18)', background: '#101211' }}>
      <video controls playsInline preload="metadata" src={url} style={{ display: 'block', width: '100%', maxHeight: 360, background: '#101211' }}>
        <track kind="captions" />
      </video>
    </figure>
  );
}
