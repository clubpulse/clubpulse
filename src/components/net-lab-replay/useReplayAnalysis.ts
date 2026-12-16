'use client';

// Gets a ball's clip and what is read from it. A reading is cached on this device per ball, so the second opening is instant and the
// clip plays straight from its signed link. The first opening downloads the clip once, plays it at once and reads it in the background.
import { useCallback, useEffect, useRef, useState } from 'react';
import { browserKV, readCached, writeCached } from '@/lib/net-lab/replay/cache';
import type { ReplayAnalysis } from '@/lib/net-lab/replay/types';
import { fetchClip, readClip } from './readClip';

export type ReplayState = {
  phase: 'loading' | 'reading' | 'ready' | 'error';
  /** 0 to 1 while reading */
  progress: number;
  /** What the video plays: the signed link, or the downloaded copy on this device. Null until known. */
  src: string | null;
  analysis: ReplayAnalysis | null;
  poseOk: boolean;
  error: string | null;
};

const start: ReplayState = { phase: 'loading', progress: 0, src: null, analysis: null, poseOk: true, error: null };

/** `preset` is for screenshots and tests: a clip and a reading that are handed in, so nothing is downloaded or read. */
export type ReplayPreset = { src: string; analysis: ReplayAnalysis };

/** A signed link lives 15 minutes; a new one is asked for a little before that. */
const LINK_STALE_MS = 12 * 60 * 1000;

export type ReplayControls = { refresh: () => Promise<boolean>; linkStale: () => boolean };

export function useReplayAnalysis(ballId: string, clipUrl: string, hand: 'RHB' | 'LHB', preset?: ReplayPreset): ReplayState & ReplayControls {
  const issued = useRef(0);
  const live = useRef(false);
  const [state, setState] = useState<ReplayState>(preset ? { phase: 'ready', progress: 1, src: preset.src, analysis: preset.analysis, poseOk: true, error: null } : start);
  useEffect(() => {
    if (preset) return;
    issued.current = Date.now();
    const ctl = new AbortController();
    let blobUrl: string | null = null;
    const kv = browserKV();
    (async () => {
      const cached = await readCached(kv, ballId);
      if (cached) { live.current = true; setState({ phase: 'ready', progress: 1, src: clipUrl, analysis: cached, poseOk: true, error: null }); return; }
      const blob = await fetchClip(clipUrl, ctl.signal);
      blobUrl = URL.createObjectURL(blob);
      setState({ ...start, phase: 'reading', src: blobUrl });
      const { analysis, poseOk } = await readClip(blob, { hand, signal: ctl.signal, onProgress: (p) => setState((s) => (s.phase === 'reading' ? { ...s, progress: p } : s)) });
      // an empty body reading is not kept: it would hide a clip that reads fine next time
      if (poseOk) await writeCached(kv, ballId, analysis);
      setState({ phase: 'ready', progress: 1, src: blobUrl, analysis, poseOk, error: null });
    })().catch((e: unknown) => {
      if ((e as { name?: string })?.name === 'AbortError') return;
      setState((s) => ({ ...s, phase: 'error', error: e instanceof Error ? e.message : 'This clip could not be read.' }));
    });
    return () => { ctl.abort(); if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [ballId, clipUrl, hand, preset]);
  // The clip plays from its signed link when the reading was cached. When the link has run out the video is given a new one;
  // the caller keeps the playback position. A downloaded copy never expires, so there is nothing to refresh for it.
  const refresh = useCallback(async (): Promise<boolean> => {
    if (!live.current) return true;
    try {
      const res = await fetch(`/api/net-lab/replay/${ballId}/link`, { cache: 'no-store' });
      const body = (await res.json().catch(() => null)) as { url?: string } | null;
      if (!res.ok || !body?.url) throw new Error('refresh');
      issued.current = Date.now();
      setState((s) => (s.phase === 'error' ? { ...s, phase: 'ready', error: null, src: body.url! } : { ...s, src: body.url! }));
      return true;
    } catch {
      setState((s) => ({ ...s, phase: 'error', error: 'The clip link has run out. Open the replay again to carry on.' }));
      return false;
    }
  }, [ballId]);
  const linkStale = useCallback(() => live.current && Date.now() - issued.current > LINK_STALE_MS, []);
  return { ...state, refresh, linkStale };
}
