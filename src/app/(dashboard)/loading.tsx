// Shown at once, inside the shell, while the next page is fetched. It also lets Next prefetch every dashboard page up
// to this point, so a click on the sidebar paints the skeleton immediately instead of waiting for the server.

export default function Loading() {
  const block = (h: number, extra?: string) => <div className={`app-skel ${extra ?? ''}`} style={{ height: h, borderRadius: 16 }} />;
  return (
    <div aria-busy="true" aria-label="Loading" role="status" style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 980 }}>
      <div className="app-skel" style={{ height: 28, width: 180, borderRadius: 10 }} />
      {block(52)}
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        {block(150)}{block(150)}{block(110)}{block(110)}
      </div>
      <style>{`.app-skel{background:#121A36;border:1px solid rgba(255,255,255,.06);animation:app-skel .9s ease-in-out infinite alternate}@keyframes app-skel{from{opacity:.55}to{opacity:1}}@media (prefers-reduced-motion: reduce){.app-skel{animation:none}}`}</style>
    </div>
  );
}
