'use client';

// The body reading for one ball is a background job on the pose service (minutes, not seconds). This keeps the replay calm while it runs:
// it asks the website how the job is going every few seconds, and starts it once for the player when no reading exists yet (which is also how
// balls analysed before the background job existed get theirs). A coach never starts anything; they see what the player's reading gives.
import { useCallback, useEffect, useRef, useState } from 'react';
import { parseClipPose, type ClipPose } from '@/lib/net-lab/replay/clip-pose';

export type PoseState = 'ready' | 'reading' | 'none' | 'failed';
export type PoseView = { state: PoseState; pose: ClipPose | null; retry: (() => void) | null };

const POLL_MS = 5000;

type Reply = { state?: unknown; pose?: unknown };

async function call(ballId: string, method: 'GET' | 'POST', force = false): Promise<{ state: PoseState; pose: ClipPose | null } | null> {
  try {
    const res = await fetch(`/api/net-lab/replay/${ballId}/pose${force ? '?force=1' : ''}`, { method, cache: 'no-store' });
    if (!res.ok) return null;
    const b = (await res.json()) as Reply;
    const state: PoseState = b.state === 'ready' || b.state === 'reading' || b.state === 'failed' ? b.state : 'none';
    const pose = state === 'ready' ? parseClipPose(b.pose) : null;
    return { state: state === 'ready' && !pose ? 'failed' : state, pose };
  } catch { return null; }
}

export function usePoseState(ballId: string, initial: { state: PoseState; pose: ClipPose | null }, canStart: boolean, off = false): PoseView {
  const [now, setNow] = useState(initial);
  const started = useRef(false);

  useEffect(() => {
    if (off || now.state !== 'reading') return;
    const timer = setInterval(async () => {
      const r = await call(ballId, 'GET');
      if (r && r.state !== 'reading') setNow(r);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [ballId, now.state, off]);

  // a ball with no reading yet: the player's own replay starts it, once
  useEffect(() => {
    if (off || !canStart || started.current || initial.state !== 'none') return;
    started.current = true;
    void call(ballId, 'POST').then((r) => { if (r) setNow(r); });
  }, [ballId, canStart, initial.state, off]);

  const retry = useCallback(() => {
    setNow({ state: 'reading', pose: null });
    void call(ballId, 'POST', true).then((r) => setNow(r ?? { state: 'failed', pose: null }));
  }, [ballId]);

  return { state: now.state, pose: now.pose ?? initial.pose, retry: canStart ? retry : null };
}
