// Instant V6 placeholder while a signed-in route streams in. Ink page, panel blocks, no layout redesign.

import '@/components/home/player-app.css';

const block = (h: number) => <div className="pa-skel-block" style={{ height: h }} />;

export function AppRouteSkeleton({ chrome = false }: { chrome?: boolean }) {
  const body = (
    <div aria-busy="true" aria-label="Loading" role="status" className="pa-skel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="pa-skel-block" style={{ height: 14, width: 96 }} />
      <div className="pa-skel-block" style={{ height: 36, width: 'min(320px, 80%)' }} />
      {block(44)}
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        {block(180)}{block(180)}{block(96)}{block(96)}
      </div>
      <span className="sr-only">Loading</span>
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
