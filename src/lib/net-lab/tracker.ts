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
//     "wantBody": true               // only for people allowed GVHMR output (see contest/body.ts `gvhmrAllowed`)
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
//     "pace": {                          // optional (contract v2). Absent from older trackers; never required.
//       "kind": "release" | "first_detection",
//       "lowKph": number, "highKph": number, "midKph": number | null,    // 0..250, low <= high
//       "confidence": "low" | "medium" | "high",                         // "high" is accepted only with validation "radar_validated"
//       "reference": string | null,                                      // e.g. "assumed_release_point"
//       "calibration": { "points": number | null, "rmsM": number | null, "cameraEnd": string | null } | null,
//       "validation": "not_validated" | "radar_validated",
//       "methodVersion": string | null
//     } | null,
//     "body": { fps, globalOrient, bodyPose, transl, impactFrame, releaseFrame } | null   // GVHMR SMPL motion for THIS ball's clip, only when wantBody; null when it failed
//     "keys": { fps, aspect, releaseFrame, stages: [stance, backlift, impact, finish] } | null   // this ball's own 2D keypoints, only when wantBody; the replay's fallback when body is null
//   }
//
//   The wait is 8 seconds unless NET_LAB_TRACKER_TIMEOUT_MS says otherwise (up to 120 000). The body keypoints are NOT part of this request: reading a whole clip takes
//   minutes, so it is a separate background job (replay/pose-job.ts, NET_LAB_POSE_URL; contract in netlab/netlab/poseservice.py).
//   202 means still working (`processing`). Anything else, or a body we cannot read, stays
//   `pending` so the player can set the runs while the tracker catches up.

import { parsePace, type PaceEstimate } from './pace';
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
  /** The pace range with its confidence and provenance, when the tracker supplied one. Absent or null for older trackers: no range is made up. */
  pace?: PaceEstimate | null;
  /** GVHMR body motion for the replay, when asked for and read. Never stored; absent or null means the replay uses the pose-based placement. */
  body?: BodyMotion | null;
  /** This ball's own 2D pose keypoints at stance, backlift, impact and finish. The replay's fallback when GVHMR gave nothing. Never stored. */
  keys?: KeyPose | null;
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
    pace: parsePace(row.pace),
    body: parseBodyMotion(row.body),
    keys: parseKeyPose(row.keys),
  };
}

export function manualTracker(): BallShotTracker {
  return { read: async () => reading('manual', MANUAL_NOTE) };
}

/** How long the ball tracker is waited for (1 to 120 seconds, default 8). The body reading is a separate background job and never waits here. */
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
