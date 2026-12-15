'use client';

// Clip > 2D | 3D on one page. Both views live here with plain client state: the toggle and header never move, the
// views crossfade in 200 ms, the 3D scene stays built once it has loaded, and both views share one play position.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ClipViewToggle, type ClipView } from './ClipViewToggle';
import { ReplayEmpty } from './ReplayEmpty';
import { ReplayViewer, ViewerSkeleton, preloadGround } from './ReplayViewer';
import type { ReplayData } from '@/lib/replay/clip';

const FADE_MS = 200;
/** The viewer's height is held from the first paint, so the page below it does not jump between views. */
const RESERVED = 'clamp(440px, calc(62vw + 120px), 780px)';

type Load = { state: 'idle' } | { state: 'loading' } | { state: 'ready'; data: ReplayData | null };

function subscribeMotion(notify: () => void) {
  const q = window.matchMedia('(prefers-reduced-motion: reduce)');
  q.addEventListener('change', notify);
  return () => q.removeEventListener('change', notify);
}

export function viewFromSearch(search: string): ClipView {
  return new URLSearchParams(search).get('view') === '3d' ? '3d' : '2d';
}

export function urlForView(href: string, view: ClipView): string {
  const url = new URL(href, 'http://local');
  if (view === '3d') url.searchParams.set('view', '3d'); else url.searchParams.delete('view');
  return `${url.pathname}${url.search}${url.hash}`;
}

export function ClipWorkspace({ initialView, children }: { initialView: ClipView; children: ReactNode }) {
  const [view, setView] = useState<ClipView>(initialView);
  const [leaving, setLeaving] = useState<ClipView | null>(null);
  const [load, setLoad] = useState<Load>(initialView === '3d' ? { state: 'loading' } : { state: 'idle' });
  const [opened3d, setOpened3d] = useState(initialView === '3d');
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, () => false);
  const position = useRef(0);
  const panel2d = useRef<HTMLDivElement>(null);
  const dataRef = useRef<ReplayData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewRef = useRef(view);

  const fetchClip = useCallback(async () => {
    try {
      const res = await fetch('/api/home/replay', { cache: 'no-store' });
      const json = (await res.json()) as { replay?: ReplayData | null };
      const next = res.ok ? json.replay ?? null : null;
      // The same clip keeps its scene; only a new one rebuilds it.
      if (!(next && dataRef.current && next.at === dataRef.current.at)) { dataRef.current = next; setLoad({ state: 'ready', data: next }); }
      else setLoad((cur) => (cur.state === 'ready' ? cur : { state: 'ready', data: dataRef.current }));
    } catch {
      setLoad({ state: 'ready', data: null });
    }
  }, []);

  // The moment in the clip, shared by both views.
  const videoOf = () => panel2d.current?.querySelector('video') ?? null;
  const toFraction = () => {
    const span = dataRef.current?.span, video = videoOf();
    if (!span || !video || !Number.isFinite(video.currentTime)) return;
    position.current = Math.min(1, Math.max(0, (video.currentTime - span[0]) / (span[1] - span[0])));
  };
  const toVideo = () => {
    const span = dataRef.current?.span, video = videoOf();
    if (!span || !video || !Number.isFinite(video.duration)) return;
    try { video.currentTime = span[0] + position.current * (span[1] - span[0]); } catch { /* the clip is not ready to seek */ }
  };

  const show = useCallback((next: ClipView, push: boolean) => {
    const from = viewRef.current;
    if (next === from) return;
    if (from === '2d') toFraction(); else toVideo();
    viewRef.current = next;
    if (next === '3d') { setOpened3d(true); setLoad((cur) => (cur.state === 'ready' ? cur : { state: 'loading' })); void fetchClip(); }
    if (timer.current) clearTimeout(timer.current);
    setLeaving(from);
    setView(next);
    timer.current = setTimeout(() => setLeaving(null), reduced ? 0 : FADE_MS);
    if (push) window.history.pushState(null, '', urlForView(window.location.href, next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchClip, reduced]);

  useEffect(() => {
    if (initialView !== '3d') return;
    const t = window.setTimeout(() => void fetchClip(), 0);
    return () => window.clearTimeout(t);
  }, [initialView, fetchClip]);
  useEffect(() => {
    const onPop = () => show(viewFromSearch(window.location.search), false);
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('popstate', onPop); if (timer.current) clearTimeout(timer.current); };
  }, [show]);

  const openGuide = () => { show('2d', true); window.dispatchEvent(new CustomEvent('open-film-guide')); };

  const fade = { transition: reduced ? 'none' : `opacity ${FADE_MS}ms ease` } as const;
  const panel = (which: ClipView, node: ReactNode, ref?: React.Ref<HTMLDivElement>) => {
    const on = view === which, fading = leaving === which;
    const shown = on || fading;
    return (
      <div ref={ref} aria-hidden={!on} inert={!on} style={{ ...fade, opacity: on ? 1 : 0, display: shown ? 'block' : 'none', ...(fading ? { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'none' } : {}) }}>
        {node}
      </div>
    );
  };

  const three = !opened3d ? null : load.state === 'ready' ? (
    load.data ? <ReplayViewer data={load.data} positionRef={position} visible={view === '3d'} /> : <ReplayEmpty onGuide={openGuide} />
  ) : <ViewerSkeleton />;

  return (
    <div>
      <ClipViewToggle active={view} onSelect={(v) => show(v, true)} onIntent={(v) => { if (v === '3d') preloadGround(); }} />
      <div style={{ position: 'relative', minHeight: view === '3d' || leaving === '3d' ? RESERVED : undefined }}>
        {panel('2d', children, panel2d)}
        {opened3d ? panel('3d', three) : null}
      </div>
    </div>
  );
}
