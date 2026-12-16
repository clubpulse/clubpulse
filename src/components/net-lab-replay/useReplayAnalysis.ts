'use client';

// Gets a ball's clip and what is read from it. A reading is cached on this device per ball, so the second opening is instant and the
// clip plays straight from its signed link. The first opening downloads the clip once, plays it at once and reads it in the background.
import { useEffect, useState } from 'react';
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

export function useReplayAnalysis(ballId: string, clipUrl: string, hand: 'RHB' | 'LHB', preset?: ReplayPreset): ReplayState {
  const [state, setState] = useState<ReplayState>(preset ? { phase: 'ready', progress: 1, src: preset.src, analysis: preset.analysis, poseOk: true, error: null } : start);
  useEffect(() => {
    if (preset) return;
    const ctl = new AbortController();
    let blobUrl: string | null = null;
    const kv = browserKV();
    (async () => {
      const cached = await readCached(kv, ballId);
      if (cached) { setState({ phase: 'ready', progress: 1, src: clipUrl, analysis: cached, poseOk: true, error: null }); return; }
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
  return state;
}
