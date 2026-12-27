// Instant V6 placeholder while a signed-in route streams in. Ink page, panel blocks, no layout redesign.

const block = (h: number, extra?: string) => (
  <div className={`app-skel ${extra ?? ''}`} style={{ height: h, borderRadius: 16 }} />
);

export function AppRouteSkeleton({ chrome = false }: { chrome?: boolean }) {
  const body = (
    <div aria-busy="true" aria-label="Loading" role="status" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="app-skel" style={{ height: 28, width: 180, borderRadius: 10 }} />
      {block(52)}
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        {block(150)}{block(150)}{block(110)}{block(110)}
      </div>
      <style>{`.app-skel{background:#121A36;border:1px solid rgba(255,255,255,.06);animation:app-skel .9s ease-in-out infinite alternate}@keyframes app-skel{from{opacity:.55}to{opacity:1}}@media (prefers-reduced-motion: reduce){.app-skel{animation:none}}`}</style>
    </div>
  );
  if (!chrome) return body;
  return (
    <div className="app-v6 min-h-screen text-white" style={{ background: '#0A1024' }}>
      <div className="flex min-h-screen">
        <div className="hidden shrink-0 md:block" style={{ width: 248, background: '#121A36', borderRight: '1px solid rgba(255,255,255,.12)' }} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div style={{ minHeight: 72, borderBottom: '1px solid rgba(255,255,255,.1)', background: '#0A1024' }} />
          <div className="app-content pb-24 md:pb-10">{body}</div>
        </div>
      </div>
    </div>
  );
}
