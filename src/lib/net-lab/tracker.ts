// The ball and shot tracker contract.
//
// The website and the phone never call a tracker themselves. They upload a clip, then
// POST /api/net-lab/balls/:id/analyse. This module is the only place that reads a delivery.
//
// Today, with NET_LAB_TRACKER_URL unset, every ball comes back as `manual`: the player sets
// the runs, and speed, line, length and the wagon stay empty.
//
// A commercial tracker drops in by setting NET_LAB_TRACKER_URL. This server POSTs the job
// below and stores whatever comes back. The screens do not change.
//
//   POST {NET_LAB_TRACKER_URL}
//   Authorization: Bearer {NET_LAB_TRACKER_KEY}   (only when the key is set)
//   {
//     "version": 1,
//     "storagePath": "<user>/<session>/<ball>.mp4",
//     "playbackUrl": "<short-lived signed url, or null>",
//     "handedness": "RHB" | "LHB",
//     "cameraEnd": "bowler" | "batter",
//     "wantBody": true,              // only for people allowed GVHMR output (see contest/body.ts `gvhmrAllowed`)
//     "wantPose": true               // always: the batter's body keypoints for this clip (RTMDet + RTMPose), stored privately
//   }
//
//   200 JSON:
//   {
//     "state": "pending" | "processing" | "ready" | "manual",
//     "ballSpeedKph": number | null,     // 0..250
//     "shotSpeedKph": number | null,     // exit speed, 0..250
//     "line": "wide_off" | "off" | "middle" | "leg" | "down_leg" | null,
//     "length": "yorker" | "full" | "good" | "short" | null,
//     "projectedRuns": 0 | 1 | 2 | 3 | 4 | 6 | null,
//     "wagonDeg": number | null,         // -180..180, 0 straight, positive toward the off side
//     "note": string | null,
//     "body": { fps, globalOrient, bodyPose, transl, impactFrame, releaseFrame } | null   // GVHMR SMPL motion for THIS ball's clip, only when wantBody; null when it failed
//     "keys": { fps, aspect, releaseFrame, stages: [stance, backlift, impact, finish] } | null   // this ball's own 2D keypoints, only when wantBody; the replay's fallback when body is null
//     "pose": { version, models, fps, sourceFps, width, height, frames: [{ i, t, kp: [[x, y, score] x 17] | null }] } | null   // the whole clip's batter, when wantPose
//   }
//
//   The wait is 8 seconds unless NET_LAB_TRACKER_TIMEOUT_MS says otherwise (up to 120 000), because reading the body of a whole clip takes longer on a CPU server.
//   202 means still working (`processing`). Anything else, or a body we cannot read, stays
//   `pending` so the player can set the runs while the tracker catches up.

import { parseClipPose, type ClipPose } from './replay/clip-pose';
import { parseBodyMotion, parseKeyPose, type BodyMotion, type KeyPose } from './contest/bodyspec';
import {
  isAnalysisState, isLength, isLine, isRunValue,
  type AnalysisState, type CameraEnd, type Hand, type Length, type Line, type RunValue,
} from './model';

export type TrackerJob = {
  storagePath: string;
  playbackUrl: string | null;
  handedness: Hand;
  cameraEnd: CameraEnd;
  /** Ask for GVHMR body motion too. Set only for allowed people; the tracker runs GVHMR on its own server, never on a phone. */
  wantBody?: boolean;
  /** Ask for the batter's body keypoints for the whole clip. The service reads them on its own server and the website keeps them privately. */
  wantPose?: boolean;
};

export type TrackerReading = {
  state: AnalysisState;
  ballSpeedKph: number | null;
  shotSpeedKph: number | null;
  line: Line | null;
  length: Length | null;
  projectedRuns: RunValue | null;
  wagonDeg: number | null;
  note: string | null;
  /** GVHMR body motion for the replay, when asked for and read. Never stored; absent or null means the replay uses the pose-based placement. */
  body?: BodyMotion | null;
  /** This ball's own 2D pose keypoints at stance, backlift, impact and finish. The replay's fallback when GVHMR gave nothing. Never stored. */
  keys?: KeyPose | null;
  /** The batter's body keypoints for the whole clip. The website stores them privately for the replay; they are not kept in the database row. */
  pose?: ClipPose | null;
};

export interface BallShotTracker {
  read(job: TrackerJob): Promise<TrackerReading>;
}

export const MANUAL_NOTE = 'Set the runs for this ball. Speed, line and length appear when the tracker has read it.';

export function reading(state: AnalysisState, note: string | null = null): TrackerReading {
  return {
    state,
    ballSpeedKph: null,
    shotSpeedKph: null,
    line: null,
    length: null,
    projectedRuns: null,
    wagonDeg: null,
    note,
  };
}

function speed(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 250) return null;
  return Math.round(value * 10) / 10;
}

function degrees(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < -180 || value > 180) return null;
  return Math.round(value * 10) / 10;
}

/** Accept a tracker body, or return null when it is not the contract. Unknown fields are ignored. */
export function parseTrackerBody(body: unknown): TrackerReading | null {
  if (!body || typeof body !== 'object') return null;
  const row = body as Record<string, unknown>;
  if (!isAnalysisState(row.state)) return null;
  const note = typeof row.note === 'string' ? row.note.trim().slice(0, 240) : '';
  return {
    state: row.state,
    ballSpeedKph: speed(row.ballSpeedKph),
    shotSpeedKph: speed(row.shotSpeedKph),
    line: isLine(row.line) ? row.line : null,
    length: isLength(row.length) ? row.length : null,
    projectedRuns: isRunValue(row.projectedRuns) ? row.projectedRuns : null,
    wagonDeg: degrees(row.wagonDeg),
    note: note || null,
    body: parseBodyMotion(row.body),
    keys: parseKeyPose(row.keys),
    pose: parseClipPose(row.pose),
  };
}

export function manualTracker(): BallShotTracker {
  return { read: async () => reading('manual', MANUAL_NOTE) };
}

/** Reading a whole clip's body takes longer than the old 8 seconds on a CPU server. NET_LAB_TRACKER_TIMEOUT_MS sets it (1 to 120 seconds). */
export function timeoutMs(env: Record<string, string | undefined>): number {
  const n = Number(env.NET_LAB_TRACKER_TIMEOUT_MS);
  return Number.isFinite(n) && n >= 1000 && n <= 120_000 ? Math.round(n) : 8000;
}

export function trackerFromEnv(
  env: Record<string, string | undefined> = process.env as Record<string, string | undefined>,
  fetchImpl: typeof fetch = fetch,
): BallShotTracker {
  const url = env.NET_LAB_TRACKER_URL?.trim();
  if (!url) return manualTracker();
  const key = env.NET_LAB_TRACKER_KEY?.trim();
  return {
    async read(job) {
      try {
        const res = await fetchImpl(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(key ? { Authorization: `Bearer ${key}` } : {}),
          },
          body: JSON.stringify({ version: 1, ...job }),
          signal: AbortSignal.timeout(timeoutMs(env)),
        });
        if (res.status === 202) return reading('processing', 'Reading this ball.');
        if (!res.ok) return reading('pending', 'The tracker is not ready yet. You can set the runs.');
        const parsed = parseTrackerBody(await res.json().catch(() => null));
        return parsed ?? reading('pending', 'The tracker reply could not be read. You can set the runs.');
      } catch {
        return reading('pending', 'The tracker is not ready yet. You can set the runs.');
      }
    },
  };
}
