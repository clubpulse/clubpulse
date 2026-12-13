// Analysis page only: the filming guide and the 3D cricket-ground render (licensed GVHMR pipeline).
export function AnalysisExtras() {
  return (
    <section className="su-section">
      <div className="su-eyebrow">Filming guide</div>
      <h2 className="su-h2 su-keep" style={{ marginTop: 12 }}>Clearer data. Faster progress.</h2>
      <div className="su-hero" style={{ marginTop: 32 }}>
        <img src="/site/media/how-to-film.png" alt="How to film: phone side on at chest height with the whole action in frame" className="su-photo" style={{ aspectRatio: 'auto' }} />
        <div style={{ display: 'grid', gap: 16 }}>
          <p className="su-lede">Prop your phone side on, level at chest height, with your whole action in frame. No wearables or sensors. Your clip is turned into a 2D pose overlay and a 3D replay you can view from any angle.</p>
          <img src="/site/media/3d-front-on.jpg" alt="3D replay of a bowling action inside a cricket ground" className="su-photo" />
        </div>
      </div>
    </section>
  );
}
