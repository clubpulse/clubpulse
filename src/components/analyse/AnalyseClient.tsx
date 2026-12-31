'use client';

import { useUploadConsent } from '@/components/safeguarding/UploadConsentGate';
import { displayFramesOf } from '@/lib/analysis/display-frames';
import { Glyph } from '@/components/icons/Glyph';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { sampleKeypoints, sampleWorld } from '@/lib/analysis/keypoints';
import { replayClip, replayData, type ReplayData } from '@/lib/replay/clip';
import { autoDetectClip, handLabel, modeLabel, otherHand, otherMode } from '@/lib/analysis/clip-auto';
import { chooseView, otherView as flipView, viewLabel, type ViewSource } from '@/lib/analysis/view-pick';
import { RtmLandmarker, keepsUp, type NormalizedLandmark } from '@/lib/analysis/rtm-engine';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { createClient } from '@/lib/supabase/client';
import { HIGHLIGHT_UPLOAD_ENABLED, HIGHLIGHTS_BUCKET, MAX_CLIPS, SEGMENT_SECONDS } from '@/lib/highlights';
import { seedDemoHighlights } from '@/app/analyse/actions';
import { NetLabClient } from '@/components/analyse/NetLabClient';
import './workspace.css';
import { getReference } from '@/lib/analysis/reference';
import { lessonIdForMark } from '@/lib/academy/fixit-map';
import {
  ELBOW_EXTENSION_LIMIT, ELBOW_KIND_LABELS, MIN_VISIBILITY, detectView, ON_TARGET, SHOT_TYPE_LABELS, UNIQUE_ACTIONS, analyseDetailed, drillFor, formatRange, formatValue,
  LOW_CONFIDENCE_MESSAGE, hasEnoughClear, hideOverallScore, lastBatTrace, lastContactTrace, withBatLandmarks, lastEyeTrace, capConfidence, choosePose, clearMetricCount, overallScore, segmentScore, weakestMeasure,
  type Analysis, type Hand, type MetricResult, type Mode, type ShotType, type View,
} from '@/lib/analysis/pose-metrics';
import { compareAnalyses, trendOver, type Comparison, type SavedAnalysis, type Trend } from '@/lib/analysis/compare';
import { ComparisonPanel } from '@/components/analyse/ComparisonPanel';
import { FilmGuide } from '@/components/analyse/FilmGuide';
import { FilmTipList } from '@/components/analyse/FilmTips';
import { batBlurNote, PRE_SLOWED_NOTE, readFileClipInfo } from '@/lib/analysis/frame-rate';
import { GUIDE_SEEN_KEY, guideCardFor, type GuideCardId } from '@/lib/analysis/film-guide';
import {
  fitToPanel, stableFit, highlightsVisible, paintOverlay, paintTimeBadge, pickHighlights, smoothOverlayFrame, strengthPhrase, strongestMeasure, workOnPhrase,
} from '@/lib/analysis/pose-overlay';
import { RECOMMENDED_LABEL, SMALL_PLAYER_MESSAGE, SMALL_PLAYER_PX, framingPrompt } from '@/lib/analysis/framing';
import { estimateBoneLengths, type BoneLengths } from '@/lib/analysis/bone-length';
import { CLEAR_IMAGE, retakeLine, retakePlan } from '@/lib/analysis/metric-confidence';
import { scoreMeaning, topFix, coachingChains } from '@/lib/analysis/coaching-causes';
import type { BatRead } from '@/lib/analysis/bat-line';
import { readBat } from '@/lib/analysis/bat-read';
import { contactLabel, scanContact, type ContactStill } from '@/lib/analysis/contact-still';
import { phaseTimes, bowlingPhaseTimes, captureStills, highlightJoint, type PhaseTime } from '@/lib/analysis/phase-stills';
import { bowlerBattingPhases } from '@/lib/analysis/bowler-phases';
import { LowerThird, type LowerThirdStill } from '@/components/analyse/LowerThird';
import { AnalysisResultView, type Moment } from '@/components/analyse/AnalysisResultView';
import { lastFarFailure, MODEL_UNAVAILABLE, readFarClip, type FarTiming } from '@/lib/analysis/far-pipeline';

/** An earlier analysis, tagged with the recording it came from */
type PastAnalysis = SavedAnalysis & { token: string };
import { detectShot, shotToScore, type ShotReading } from '@/lib/analysis/shot-detect';
import { MAX_BALLS, pickBestWorst, settledBalls } from '@/lib/analysis/film-session';
import { FilmBalls } from '@/components/analyse/FilmBalls';
import { clipZoomBox, zoomStyle, type ZoomBox } from '@/lib/analysis/far-zoom';
import { scoreBreakdown } from '@/lib/analysis/score-breakdown';
import { Disclosure } from '@/components/ui/Disclosure';
import { ArrowRight, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { fallbackSimpleRead, parseSimpleRead, twoLines, type SimpleRead } from '@/lib/coach/simple-read';
import { SessionBar } from '@/components/analyse/SessionBar';
import { BULK_BALL_LIMIT, BULK_READ_MS, SINGLE_CLIP_READ_MS, clipReadNotice, readWindowMs, seekStepSeconds, videoWasCut } from '@/lib/analysis/clip-read';
import { bestAndWorst, clipTime, splitDeliveries, splitShots, windowAround, type ShotWindow } from '@/lib/analysis/shot-split';

export type AnalyseTab = 'pose' | 'net';

const GOLD   = '#C6FF1A';
const CRIMSON = '#C6FF1A';


const RECORD_MS = 5000;
// How far an uploaded clip is read depends on bulk vs one clip. See clip-read.ts.
const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;
// Segments shorter than this (e.g. the tail when the camera stops) aren't worth keeping as clips
const MIN_CLIP_SECONDS = 2;

/** One shot or delivery found in an uploaded clip, already marked */
type ShotEntry = {
  /** The frames of the whole clip that belong to it */
  win: ShotWindow;
  /** Frame of the whole clip to show for it, and when in the clip it happened */
  key: number;
  time: number;
  /** Batting only: the shot played */
  shot?: ShotType;
  read: ShotReading | null;
  analysis: Analysis;
  overall: number;
};

/** Marks one shot or delivery of a clip by itself. Null when a player cannot be seen well enough in it. */
function markWindow(
  data: { frames: NormalizedLandmark[][]; times: number[] }, win: ShotWindow,
  settings: { mode: Mode; hand: Hand; view: View; shotType: ShotChoice }, w: number, h: number,
  lengths?: BoneLengths,
): ShotEntry | null {
  const part = data.frames.slice(win.start, win.end + 1);
  const batting = settings.mode === 'batting';
  const read = batting ? detectShot(part, w, h, { view: settings.view, hand: settings.hand }) : null;
  const shot: ShotType | undefined = batting ? shotToScore(read, settings.shotType) : undefined;
  const marked = analyseDetailed(part, settings.mode, settings.hand, w, h, shot, settings.view, data.times.slice(win.start, win.end + 1), { lengths });
  if (!marked.ok) return null;
  return {
    win, key: win.start + marked.analysis.keyFrame, time: data.times[win.peak], shot, read,
    analysis: marked.analysis, overall: overallScore(marked.analysis.metrics),
  };
}

type Phase = 'idle' | 'loading' | 'ready' | 'recording' | 'done';

// Highlight recording: the camera stream is recorded in back-to-back 5-second segments, each its own playable
// file. Each finished segment is scored from the landmarks seen while it recorded; only the top clips stay in memory.
type ScoredClip = { blob: Blob; score: number; start_sec: number; end_sec: number };
/** The shot the player picked, or 'auto' to have it worked out from the clip. */
type ShotChoice = ShotType | 'auto';

type Segment = { recorder: MediaRecorder; chunks: Blob[]; frames: NormalizedLandmark[][]; totalFrames: number; startedAt: number };
type Session = {
  stream: MediaStream; mimeType: string; width: number; height: number; startedAt: number;
  current: Segment | null; pending: Promise<void>[]; best: ScoredClip[]; segments: number;
};

/** Waits until a clip has its first picture, or fails if this device cannot play it. */
function clipReady(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(video.error ?? new Error('unreadable')); };
    const timer = window.setTimeout(fail, 20000);
    const cleanup = () => {
      window.clearTimeout(timer);
      video.removeEventListener('loadeddata', done);
      video.removeEventListener('error', fail);
    };
    video.addEventListener('loadeddata', done);
    video.addEventListener('error', fail);
    video.load();
  });
}

type ClipFrames = {
  until: number;
  /** Far read only: the real measured landmarks before pan blanking, for drawing. Same length as `frames`. */
  display?: NormalizedLandmark[][];
  /** Film session: runs until 18 balls are counted or the player taps Done */
  live?: boolean;
  frames: NormalizedLandmark[][];
  /** Real-world points in metres for each frame, in step with `frames`; null where the detector gave none. */
  world?: Array<NormalizedLandmark[] | null>;
  times: number[];
  seen: number;
  extra: number;
  /** Video time, in seconds, at which a file read stops. Camera takes use the wall clock in `until`. */
  limitSec?: number;
  bulk?: boolean;
  /** The file continued after limitSec. */
  cutShort?: boolean;
  /** A phone too slow to read live: the camera is recorded cleanly, and the clip is read right after it ends. */
  capture?: { recorder: MediaRecorder; chunks: Blob[]; mime: string };
};

/** Moves a paused clip to a moment and waits until that picture is on screen. */
/** The RTM models give picture points only, so there are no real-world points (metres) to keep; the 3D replay uses the picture points. */
function worldFor(): null { return null; }

/** What a saved clip keeps for the 3D replay: image points, real-world points, the picture size and the span of the clip. */
function replayExtra(recording: ClipFrames, video: HTMLVideoElement) {
  const times = recording.times;
  return {
    keypoints: sampleKeypoints(recording.frames),
    world: sampleWorld(recording.world ?? []),
    frameSize: [video.videoWidth, video.videoHeight],
    clipSpan: times.length ? [Math.round(times[0] * 1000) / 1000, Math.round(times[times.length - 1] * 1000) / 1000] : undefined,
  };
}

function seekTo(video: HTMLVideoElement, time: number, wait = true, limitMs = 8000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => { video.removeEventListener('seeked', done); reject(new Error('unreadable')); }, limitMs);
    const done = () => {
      window.clearTimeout(timer);
      // One more frame so the new picture has been drawn before it is read (the far detector does not need it)
      if (wait) requestAnimationFrame(() => resolve());
      else resolve();
    };
    video.addEventListener('seeked', done, { once: true });
    // Asking for the moment it is already on would never report back
    video.currentTime = Math.abs(video.currentTime - time) < 0.001 ? time + 0.001 : time;
  });
}

/** How the far read's seeks went: printed with ?farlog=1. Logging only, nothing is decided from it. */
const seekStats = { count: 0, waitedForSeeked: 0, maxDeltaMs: 0 };

/**
 * The plain seek (as before) with two guards for a loaded machine: the clip is paused first, and a new seek is
 * never started while the last one is still running (setting currentTime then restarts it, and under load it
 * can stall for good). The presented media time is logged for each sample and never used to decide anything.
 */
async function seekGuarded(video: HTMLVideoElement, time: number, wait = true): Promise<void> {
  if (!video.paused) video.pause();
  if (video.seeking) {
    seekStats.waitedForSeeked += 1;
    await new Promise<void>((resolve) => {
      const done = () => { window.clearTimeout(limit); video.removeEventListener('seeked', done); resolve(); };
      const limit = window.setTimeout(done, 5000);
      video.addEventListener('seeked', done);
    });
  }
  type Rvfc = { requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number };
  let presented: number | null = null;
  const rv = video as unknown as Rvfc;
  // Only a frame shown while the clip is paused counts for the log
  if (rv.requestVideoFrameCallback) rv.requestVideoFrameCallback((_now, meta) => { if (video.paused) presented = meta.mediaTime; });
  // A loaded machine can take far longer than 8 s over one seek; the far read waits up to 30 s, then skips that sample
  await seekTo(video, time, wait, 30000);
  seekStats.count += 1;
  const shown = presented ?? video.currentTime;
  const delta = Math.round(Math.abs(shown - time) * 1000);
  seekStats.maxDeltaMs = Math.max(seekStats.maxDeltaMs, delta);
  if (new URLSearchParams(window.location.search).get('farlog') === '1') console.info(`[far] seek ${time.toFixed(3)} s presented ${shown.toFixed(3)} s (${delta} ms)`);
}

/** What to tell the player when an uploaded clip cannot be read. */
function clipError(err: unknown): string {
  const unsupported = typeof MediaError !== 'undefined' && err instanceof MediaError
    && (err.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED || err.code === MediaError.MEDIA_ERR_DECODE);
  if (unsupported || (err instanceof DOMException && err.name === 'NotSupportedError')) {
    return 'This device cannot play that kind of video. Clips filmed on a phone (MP4 or MOV) always work. For another format, save or export it as MP4 first.';
  }
  if (err instanceof Error && err.message === 'too-short') {
    return 'That clip is too short. Film at least 2 seconds, from stance or the run-up through the finish.';
  }
  return 'We could not read that video. Try it again, or use a clip filmed on your phone.';
}

/** A clip recorded in the browser has no length written in it (it reads as infinite). Jumping far past the end makes the browser work it out. */
async function settleDuration(video: HTMLVideoElement) {
  if (Number.isFinite(video.duration)) return;
  await new Promise<void>((resolve) => {
    const done = () => { video.removeEventListener('durationchange', check); window.clearTimeout(timer); resolve(); };
    const check = () => { if (Number.isFinite(video.duration)) { video.currentTime = 0; done(); } };
    const timer = window.setTimeout(done, 4000);
    video.addEventListener('durationchange', check);
    video.currentTime = 1e101;
  });
}

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return null;
  // Safari records MP4 only
  return ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']
    .find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

function startSegment(session: Session, now: number): Segment {
  const recorder = new MediaRecorder(session.stream, { mimeType: session.mimeType, videoBitsPerSecond: 2_500_000 });
  const segment: Segment = { recorder, chunks: [], frames: [], totalFrames: 0, startedAt: now };
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) segment.chunks.push(event.data);
  };
  recorder.start();
  return segment;
}

function finishSegment(session: Session, segment: Segment, mode: Mode, hand: Hand, now = performance.now(), choice?: ShotChoice, view: View = 'side') {
  const shotType: ShotType | undefined = mode === 'batting'
    ? shotToScore(detectShot(segment.frames, session.width, session.height, { view, hand }), choice ?? 'auto')
    : undefined;
  const seconds = (now - segment.startedAt) / 1000;
  const long = seconds >= MIN_CLIP_SECONDS;
  const score = long ? segmentScore(segment.frames, segment.totalFrames, mode, hand, session.width, session.height, shotType, view) : 0;
  if (long) session.segments += 1;
  segment.frames = [];

  const start_sec = Math.round((segment.startedAt - session.startedAt) / 100) / 10;
  const keep = () => {
    if (score <= 0) return;
    const clip = { blob: new Blob(segment.chunks, { type: session.mimeType }), score, start_sec, end_sec: Math.round((start_sec + seconds) * 10) / 10 };
    session.best = [...session.best, clip].sort((a, b) => b.score - a.score).slice(0, MAX_CLIPS);
  };

  // The final chunk arrives just before "stop", so the file is only complete once that fires
  session.pending.push(new Promise<void>((resolve) => {
    if (segment.recorder.state === 'inactive') {
      keep();
      resolve();
      return;
    }
    segment.recorder.onstop = () => {
      keep();
      resolve();
    };
    segment.recorder.stop();
  }));
}

// How many canvas pixels make one pixel on screen. A 1080-wide phone video shown 300 wide needs
// lines 3.6 times thicker, or the skeleton is too thin to see.
function screenScale(canvas: HTMLCanvasElement) {
  if (!canvas.clientWidth || !canvas.clientHeight) return 1;
  return Math.max(1, canvas.width / canvas.clientWidth, canvas.height / canvas.clientHeight);
}

function drawPose(ctx: CanvasRenderingContext2D, lm: NormalizedLandmark[], options?: {
  mode: Mode; hand: Hand; view: View; shot?: ShotType; metrics?: MetricResult[]; highlights?: boolean; badge?: number;
  /** All the clip's frames: the panel then keeps one stable scale for the whole clip */
  clip?: NormalizedLandmark[][];
}) {
  const { width: w, height: h } = ctx.canvas;
  const k = screenScale(ctx.canvas);
  const withBat = options?.metrics ? withBatLandmarks(lm, options.metrics) : lm;
  const raw = withBat.map((point) => ({ x: point.x * w, y: point.y * h, visibility: point.visibility }));
  // Fit the batter to the panel: centred, with padding, so a small or off-centre player never leaves a big empty void
  const points = fitToPanel(raw, w, h, options?.clip ? stableFit(options.clip, w, h) : null);
  paintOverlay(ctx, points, {
    mode: options?.mode ?? 'batting',
    hand: options?.hand ?? 'right',
    highlights: options?.highlights && options.metrics
      ? pickHighlights(options.metrics, options.mode, options.hand, options.view, options.shot)
      : [],
    scale: k,
    headCap: 22 * k,
    panel: true,
    // The bat read is for the frame nearest contact, so it is drawn only around that moment
    bat: !!options?.highlights,
  });
  if (options?.badge != null) paintTimeBadge(ctx, options.badge, k);
}

function scoreColour(score: number) {
  if (score >= ON_TARGET) return GOLD;
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}

function Toggle<T extends string>({ value, options, onChange, disabled, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; disabled?: boolean; label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border p-1" style={{ borderColor: 'rgba(16,18,17,0.12)', background: '#ffffff' }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className="rounded-md px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60"
            style={{ background: active ? CRIMSON : 'transparent', color: active ? '#0A1024' : '#3d4440' }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** The clip on screen, for the 2D/3D switch: a number that stays the same for that clip, and what the 3D view needs from it. */
export type ClipInfo = { id: number; replay: ReplayData | null };

export function AnalyseClient({ poseOnly = false, initialTab = 'pose', onClip }: { poseOnly?: boolean; initialTab?: AnalyseTab; onClip?: (clip: ClipInfo) => void }) {
  const tab: AnalyseTab = initialTab;
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<RtmLandmarker | null>(null);
  // Live camera speed: how long each read takes, and (when the phone cannot keep up) the clip being captured to be read right after
  const msRef = useRef<number[]>([]);
  // False once the page is left: slow-phone reads and the capture hand-over stop touching the screen
  const aliveRef = useRef(true);
  const slowRef = useRef(false);
  const busyRef = useRef(false);
  const analyseFileRef = useRef<(file: File, bulk?: boolean) => Promise<void>>(async () => undefined);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const recordingRef = useRef<ClipFrames | null>(null);
  // The last analysed clip's poses and when each was seen, for replaying an uploaded video with the skeleton
  const onClipRef = useRef(onClip);
  useEffect(() => { onClipRef.current = onClip; });
  const clipSeq = useRef(0);
  const announceClip = useCallback((recording: ClipFrames, video: HTMLVideoElement) => {
    const id = ++clipSeq.current;
    const clip = replayClip({ ...replayExtra(recording, video), hand: settingsRef.current.hand });
    onClipRef.current?.({ id, replay: clip ? { ...replayData(clip), at: String(id) } : null });
  }, []);
  const [phaseStills, setPhaseStills] = useState<LowerThirdStill[]>([]);
  const phaseTimesRef = useRef<PhaseTime[]>([]);
  const contactKindRef = useRef<'ball' | 'estimated'>('estimated');
  const stillCaptureRef = useRef<{ frames: NormalizedLandmark[][]; times: number[]; mode: 'batting' | 'bowling'; hand: 'right' | 'left'; view: 'side' | 'front'; metrics: MetricResult[]; highlight: number | null } | null>(null);
  // Moments of the analysed clip, in seconds, for the video-first review (the measured key position is always one of them)
  const [reviewMoments, setReviewMoments] = useState<Moment[]>([]);
  const replayRef = useRef<{ frames: NormalizedLandmark[][]; display?: NormalizedLandmark[][]; world?: Array<NormalizedLandmark[] | null>; times: number[]; seen: number; extra: number } | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const trackedPose = useRef<NormalizedLandmark[] | null>(null);
  // Set when the far-distance read produced the poses: size is then judged in source pixels, not share of frame
  // Frame rate of the file and the view the detector read, kept for the [far] timing line (logging only)
  const clipFpsRef = useRef<{ fps: number | null; preSlowed: boolean }>({ fps: null, preSlowed: false });
  const viewLogRef = useRef<Record<string, unknown> | null>(null);
  const farRef = useRef<{ playerPx: number; panTimes: number[]; notice: string | null; timing?: FarTiming; checksum?: string; bat?: BatRead | null; contactAt?: number; still?: ContactStill; bowler?: import('@/lib/analysis/bowler-phases').BowlerCue[] } | null>(null);

  const [mode, setMode] = useState<Mode>('bowling');
  const [hand, setHand] = useState<Hand>('right');
  const [shotType, setShotType] = useState<ShotChoice>('auto');
  // What the clip was read as, when the shot was left on Auto
  const [reading, setReading] = useState<ShotReading | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  // How far through an uploaded clip the frame-by-frame read is, as a percentage
  const [progress, setProgress] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  // Film session: the next recording is a live 18-ball session; the count of balls seen so far; whether the result on screen is one
  const [liveNext, setLiveNext] = useState(false);
  const [ballCount, setBallCount] = useState(0);
  const [liveResult, setLiveResult] = useState(false);
  const liveTickRef = useRef(0);
  const [results, setResults] = useState<MetricResult[] | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [highlights, setHighlights] = useState<'idle' | 'uploading' | 'ready'>('idle');
  // Where the frames come from: the live camera, or a clip the player picked
  const [source, setSource] = useState<'camera' | 'file'>('camera');
  const sourceRef = useRef<'camera' | 'file'>('camera');
  // 'user' is the selfie camera; 'environment' is the back camera, for when someone else films
  const [facing, setFacing] = useState<'user' | 'environment'>('environment');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [framingHint, setFramingHint] = useState<string | null>(null);
  const [sizing, setSizing] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideFocus, setGuideFocus] = useState<GuideCardId | null>(null);
  // Upload picks from the library or files; bulk film opens the camera for one long clip
  const fileInputRef = useRef<HTMLInputElement>(null);
  // The uploaded clip's real frame rate, read from the file's own index; null for the camera or an unknown format
  const [clipFps, setClipFps] = useState<number | null>(null);
  const [clipPreSlowed, setClipPreSlowed] = useState(false);
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const [filmOpen, setFilmOpen] = useState(false);
  const busy = phase === 'loading' || phase === 'recording';
  // Nothing is filmed, chosen or analysed until the safeguarding consent is recorded on the server
  const consent = useUploadConsent('analyse');
  const fileUrlRef = useRef<string | null>(null);
  // The position shown in the figure under the video
  const [detail, setDetail] = useState<(Analysis & { pose: NormalizedLandmark[]; width: number; height: number; farPx?: number; farNotice?: string | null }) | null>(null);
  const [coaching, setCoaching] = useState<{ state: 'idle' | 'loading' | 'ready'; text?: string; summary?: SimpleRead | null }>({ state: 'idle' });
  // Shape of the picture, so an upright phone video gets an upright box
  const [aspect, setAspect] = useState<number>(16 / 9);
  const [replaying, setReplaying] = useState(false);
  // Far clips: one stable zoom window on the batter, for the clean video only, on by default; null on close clips and the live camera
  const [zoomBox, setZoomBox] = useState<ZoomBox | null>(null);
  const [zoomOn, setZoomOn] = useState(true);
  // Shown in the empty video box when a clip was cleared and a new one is needed
  const [notice, setNotice] = useState<string | null>(null);
  // This phone cannot read the body fast enough to follow the camera live, so it records the clip and reads it right after
  const [slowDevice, setSlowDevice] = useState(false);
  // The separate shots or deliveries found in an uploaded clip, and the one on screen
  const [shots, setShots] = useState<ShotEntry[] | null>(null);
  const [shotPick, setShotPick] = useState(0);
  // Written feedback already fetched for a shot, so going back to it does not ask again
  const coachCache = useRef(new Map<number, { text: string; summary: SimpleRead | null }>());
  // The technique session this visit is working in: started with the first clip, ended with End session
  const [techSession, setTechSession] = useState<{ id: string; balls: number } | null>(null);
  const techSessionRef = useRef<string | null>(null);
  const sessionStarting = useRef<Promise<string | null> | null>(null);
  // Sessions are not switched on (the server said so): carry on without them for the rest of the visit
  const sessionsOff = useRef(false);
  // Saves still on their way, so End session waits for them
  const pendingSaves = useRef(0);
  const [ending, setEnding] = useState(false);
  // Earlier analyses by kind (discipline, view, shot), for "what changed since last time"
  const historyRef = useRef(new Map<string, PastAnalysis[]>());
  const groupRef = useRef(0);
  const compareSeq = useRef(0);
  const [compare, setCompare] = useState<{ state: 'idle' | 'loading' | 'ready' | 'error'; data?: Comparison | null; trend?: Trend | null }>({ state: 'idle' });
  // Which analysed frame of an uploaded clip is on screen, and how many there are, for stepping through
  const [frameAt, setFrameAt] = useState<{ index: number | null; total: number; key: number } | null>(null);

  // Mode/hand/shotType are read when a recording finishes, from inside the rAF loop
  // Where the camera is standing: square of the wicket, or looking straight down the pitch
  const [view, setView] = useState<View>('side');
  const settingsRef = useRef({ mode, hand, shotType, view });
  // Where the view came from: detected from the clip, answered by the player, or corrected by them.
  const forcedViewRef = useRef<{ view: View; source: ViewSource } | null>(null);
  // One automatic read of Bowling or Batting and the hand per upload; a correction by the player stops it running again
  const clipAutoDone = useRef(false);
  const [showFix, setShowFix] = useState(false);
  const viewSourceRef = useRef<ViewSource | null>(null);
  const [viewShown, setViewShown] = useState<{ view: View; source: ViewSource } | null>(null);
  // Film: the first seconds of stance decide the view, which is then locked for the session
  const liveProbe = useRef<{ t0: number; frames: NormalizedLandmark[][]; locked: boolean }>({ t0: 0, frames: [], locked: false });
  const lengthsRef = useRef<BoneLengths | undefined>(undefined);
  const sizingRef = useRef(false);
  const sizeFrames = useRef<NormalizedLandmark[][]>([]);
  const sizeTimer = useRef<number | null>(null);
  useEffect(() => {
    settingsRef.current = { mode, hand, shotType, view };
  }, [mode, hand, shotType, view]);

  const PREFS_KEY = 'shiftup.analyse';
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as { mode?: Mode; hand?: Hand; view?: View; facing?: 'user' | 'environment' } | null;
        if (saved?.mode === 'bowling' || saved?.mode === 'batting') setMode(saved.mode);
        // Opened from an Academy lesson: the lesson decides batting or bowling
        const asked = new URLSearchParams(window.location.search).get('mode');
        if (asked === 'batting' || asked === 'bowling') setMode(asked);
        if (saved?.hand === 'right' || saved?.hand === 'left') setHand(saved.hand);
        if (saved?.facing === 'user' || saved?.facing === 'environment') setFacing(saved.facing);
        else if (window.matchMedia('(pointer: coarse)').matches) setFacing('environment');
      } catch { /* a bad saved value just leaves the defaults */ }
      setPrefsLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!prefsLoaded) return;
    localStorage.setItem(PREFS_KEY, JSON.stringify({ mode, hand, facing }));
  }, [prefsLoaded, mode, hand, facing]);
  useEffect(() => {
    if (!prefsLoaded) return;
    let unseen = false;
    try { unseen = localStorage.getItem(GUIDE_SEEN_KEY) !== 'seen'; } catch { unseen = false; }
    if (!unseen) return;
    const timer = window.setTimeout(() => {
      setGuideFocus(null);
      setGuideOpen(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [prefsLoaded]);
  // The 3D view's empty state asks for the film guide.
  useEffect(() => {
    const open = () => { setGuideFocus(null); setGuideOpen(true); };
    window.addEventListener('open-film-guide', open);
    return () => window.removeEventListener('open-film-guide', open);
  }, []);
  const closeGuide = useCallback(() => {
    try { localStorage.setItem(GUIDE_SEEN_KEY, 'seen'); } catch { /* ignore */ }
    setGuideOpen(false);
  }, []);
  const openGuide = useCallback((card: GuideCardId | null) => {
    setGuideFocus(card);
    setGuideOpen(true);
  }, []);

  // Tears everything down; a highlight session still in sessionRef is discarded (turnOff takes it out first to keep it)
  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    const recorder = sessionRef.current?.current?.recorder;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    const capturing = recordingRef.current?.capture?.recorder;
    if (capturing && capturing.state !== 'inactive') capturing.stop();
    sessionRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recordingRef.current = null;
    replayRef.current = null;
    setPhaseStills([]);
    setReviewMoments([]);
    liveProbe.current = { t0: 0, frames: [], locked: false };
    setReplaying(false);
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.onended = null;
      video.srcObject = null;
      if (fileUrlRef.current) video.removeAttribute('src');
    }
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
    fileUrlRef.current = null;
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      recordingRef.current?.capture?.recorder.state === 'recording' && recordingRef.current.capture.recorder.stop();
      stopCamera();
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, [stopCamera]);

  // Starts the session on the first clip. Never blocks analysis: when sessions are not available the clip is saved as before.
  const ensureTechSession = useCallback(async (): Promise<string | null> => {
    if (techSessionRef.current) return techSessionRef.current;
    if (sessionsOff.current) return null;
    if (sessionStarting.current) return sessionStarting.current;
    const { mode: m, hand: hd } = settingsRef.current;
    const started = fetch('/api/analysis/sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: m, hand: hd }) })
      .then(async (r) => {
        if (!r.ok) { if (r.status === 503) sessionsOff.current = true; return null; }
        const d = (await r.json()) as { session?: { id?: string } };
        const id = d.session?.id ?? null;
        if (id && aliveRef.current) { techSessionRef.current = id; setTechSession({ id, balls: 0 }); }
        return id;
      })
      .catch(() => null)
      .finally(() => { sessionStarting.current = null; });
    sessionStarting.current = started;
    return started;
  }, []);

  // Saves one analysed ball into history, in the active session when there is one. Never throws.
  const saveBall = useCallback(async (resultJson: object, paragraph: string | null, extra: Record<string, unknown> = {}): Promise<void> => {
    try {
      const sid = await ensureTechSession();
      const res = await fetch('/api/analysis/save-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...consent.getHeaders() },
        body: JSON.stringify({ analysis_type: 'pose', result_json: resultJson, coaching_paragraph: paragraph, ...(sid ? { session_id: sid } : {}), ...extra }),
      });
      if (res.ok && aliveRef.current) setTechSession((cur) => (cur ? { ...cur, balls: cur.balls + 1 } : cur));
      if (res.ok) {
        const saved = await res.json().catch(() => null) as { id?: string } | null;
        const src = videoRef.current?.currentSrc;
        if (saved?.id && src) {
          void (async () => {
            try {
              const { captureStills } = await import('@/lib/analysis/phase-stills');
              const phases = phaseTimesRef.current;
              if (!phases.length) return;
              const cap = stillCaptureRef.current;
              const shots = await captureStills(src, phases, 480, cap ? { frames: cap.frames, times: cap.times, mode: cap.mode, hand: cap.hand, view: cap.view, metrics: cap.metrics, highlight: cap.highlight } : {});
              const times: Record<string, number> = {};
              for (const p of phases) times[p.key] = p.time;
              const body: Record<string, unknown> = { analysisId: saved.id ?? '', contactKind: contactKindRef.current ?? 'estimated', times };
              if (!body.analysisId) return;
              for (const s of shots) body[s.key] = s.src;
              await fetch('/api/analysis/stills', { method: 'POST', headers: { 'Content-Type': 'application/json', ...consent.getHeaders() }, body: JSON.stringify(body) });
            } catch { /* stills are best-effort */ }
          })();
        }
      }
    } catch { /* history is a nice-to-have */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ensureTechSession]);

  // Every other shot or delivery found in a Live or Bulk clip is its own saved ball, with a short note built from its own marks
  const saveOtherBalls = useCallback((entries: ShotEntry[], bestIndex: number) => {
    const { mode: m, hand: hd, view: vw } = settingsRef.current;
    entries.forEach((e, i) => {
      if (i === bestIndex) return;
      const live = e.analysis.metrics.filter((mk) => !mk.excused);
      const sorted = [...live].sort((a, b) => a.score - b.score);
      const summary = fallbackSimpleRead(sorted[0]?.label, sorted[sorted.length - 1]?.label);
      pendingSaves.current += 1;
      void saveBall({
        mode: m, hand: hd, view: vw, viewSource: viewSourceRef.current ?? undefined, shotType: e.shot, frameCount: e.analysis.framesSeen, overall: e.overall,
        elbowCheck: e.analysis.elbow ?? null, unique: e.analysis.unique, clipBall: i + 1,
        metrics: e.analysis.metrics.map((mk) => ({ key: mk.key, label: mk.label, value: mk.value, score: mk.score, excused: mk.excused ?? false })),
        summary,
      }, twoLines(summary)).finally(() => { pendingSaves.current = Math.max(0, pendingSaves.current - 1); });
    });
  }, [saveBall]);

  // Asks for the written feedback on one analysis. `save` also stores the result in history.
  const requestCoaching = useCallback((
    analysis: Analysis, shot: ShotType | undefined, frames: number, cacheKey: number | null, save: boolean, extra: Record<string, unknown> = {},
  ) => {
    const { mode: m, hand: hd, view: vw } = settingsRef.current;

    // Compare with earlier analyses of the same kind. A new recording starts a new group, so the
    // shots of one session are compared with earlier sessions and never with each other.
    if (save) groupRef.current += 1;
    const recording = groupRef.current;
    const kind = `${m}|${vw}|${m === 'batting' ? shot ?? '' : ''}`;
    const seq = ++compareSeq.current;
    const overall = overallScore(analysis.metrics);
    const now = { overall, metrics: analysis.metrics };
    const resultJson = {
      mode: m, hand: hd, view: vw, viewSource: viewSourceRef.current ?? undefined, shotType: shot, frameCount: frames, overall,
      elbowCheck: analysis.elbow ?? null, unique: analysis.unique,
      metrics: analysis.metrics.map((mk) => ({ key: mk.key, label: mk.label, value: mk.value, score: mk.score, excused: mk.excused ?? false })),
      ...extra,
    };

    // Asks for the written feedback, telling Coach AI what changed since last time
    const write = (earlier: PastAnalysis[]) => {
      const cached = cacheKey !== null ? coachCache.current.get(cacheKey) : undefined;
      if (cached) {
        setCoaching({ state: 'ready', text: cached.text, summary: cached.summary });
        return;
      }
      const previous = earlier[0];
      setCoaching({ state: 'loading' });
      if (save) pendingSaves.current += 1;
      fetch('/api/analysis/coaching-read', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', ...consent.getHeaders() },
        body:    JSON.stringify({
          pose: true, mode: m, hand: hd, view: vw, unique: analysis.unique, shotType: shot, metrics: resultJson.metrics.filter((mk) => !mk.excused), overall,
          previous: previous ? { overall: previous.overall, metrics: previous.metrics.filter((p) => !p.excused).map((p) => ({ key: p.key, score: p.score })) } : undefined,
          trend: earlier.length >= 2 ? [...earlier].reverse().map((p) => p.overall) : undefined,
        }),
      })
        .then((r) => r.ok ? r.json() : null)
        .then((coachData: { paragraph?: string; summary?: unknown; oneFix?: unknown } | null) => {
          const summary = parseSimpleRead(coachData?.summary);
          const paragraph = coachData?.paragraph ?? (summary ? twoLines(summary) : undefined);
          if (paragraph && cacheKey !== null) coachCache.current.set(cacheKey, { text: paragraph, summary });
          if (seq === compareSeq.current) setCoaching(paragraph ? { state: 'ready', text: paragraph, summary } : { state: 'idle' });
          if (!save) return;
          // Remembered for the rest of this visit, so the next recording is compared with this one
          historyRef.current.set(kind, [
            { mode: m, view: vw, shotType: shot ?? null, overall, metrics: resultJson.metrics, createdAt: new Date().toISOString(), token: `${recording}:${cacheKey}` },
            ...(historyRef.current.get(kind) ?? []),
          ]);
          const lessonParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('lesson') : null;
          const phaseTimesSaved = Object.fromEntries(phaseTimesRef.current.map((p) => [p.key, p.time]));
          const withRead = { ...resultJson, ...(summary ? { summary } : {}), ...(coachData?.oneFix ? { oneFix: coachData.oneFix } : {}), ...(phaseTimesRef.current.length ? { phaseTimes: phaseTimesSaved } : {}) };
          return saveBall(withRead, paragraph ?? null, lessonParam ? { lesson_id: lessonParam, score: overall, analysis: m } : {}).finally(() => { pendingSaves.current -= 1; });
        })
        .catch(() => { if (seq === compareSeq.current) setCoaching({ state: 'idle' }); if (save) pendingSaves.current = Math.max(0, pendingSaves.current - 1); });
    };

    const show = (list: PastAnalysis[]) => {
      // Everything from before this recording, newest first
      const earlier = list.filter((r) => !r.token.startsWith(`${recording}:`)).slice(0, 4);
      if (seq === compareSeq.current) {
        setCompare({ state: 'ready', data: earlier[0] ? compareAnalyses(now, earlier[0]) : null, trend: trendOver(now, earlier) });
      }
      write(earlier);
    };

    const known = historyRef.current.get(kind);
    if (known) show(known);
    else {
      setCompare({ state: 'loading' });
      setCoaching({ state: 'loading' });
      fetch(`/api/analysis/history?mode=${m}&view=${vw}&shot=${m === 'batting' ? shot ?? '' : ''}`)
        .then(async (r) => {
          if (!r.ok) throw new Error('history');
          return r.json() as Promise<{ results?: SavedAnalysis[] }>;
        })
        .then((d) => {
          const fetched = (d.results ?? []).map((r, i) => ({ ...r, token: `saved:${i}` }));
          const merged = [...(historyRef.current.get(kind) ?? []), ...fetched];
          historyRef.current.set(kind, merged);
          show(merged);
        })
        .catch(() => {
          if (seq === compareSeq.current) setCompare({ state: 'error' });
        });
    }
  }, [saveBall]);

  // Puts one shot of a session on screen: its marks, its figure, and the clip held on its key position
  const presentShot = useCallback((entry: ShotEntry, index: number) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const data = replayRef.current;
    if (!video || !data) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    video.pause();
    setReplaying(false);
    setShotPick(index);
    setReading(entry.read);
    setFrameCount(entry.analysis.framesSeen);
    setResults(entry.analysis.metrics);
    setDetail({ ...entry.analysis, pose: displayFramesOf(data)[entry.key], width: video.videoWidth, height: video.videoHeight });
    setFrameAt({ index: entry.key, total: data.frames.length, key: entry.key });
    // Far uploaded clips with several shots: the zoom follows the active shot (about a second and a half either side). Live and close clips stay null.
    {
      const near = data.frames.filter((_, i) => Math.abs((data.times[i] ?? 0) - entry.time) <= 1.5);
      setZoomBox(sourceRef.current === 'file' ? clipZoomBox(near, farRef.current != null) : null);
    }
    const draw = () => {
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const settings = settingsRef.current;
      drawPose(ctx, smoothOverlayFrame(displayFramesOf(data), entry.key, data.times), {
        clip: displayFramesOf(data),
        mode: settings.mode, hand: settings.hand, view: settings.view, shot: entry.shot,
        metrics: entry.analysis.metrics, highlights: true,
      });
    };
    if (Math.abs(video.currentTime - data.times[entry.key]) < 0.001) draw();
    else {
      video.addEventListener('seeked', draw, { once: true });
      video.currentTime = data.times[entry.key];
    }
  }, []);

  const finishRecording = useCallback(() => {
    const recording = recordingRef.current;
    const video = videoRef.current;
    recordingRef.current = null;
    if (!recording || !video) return;

    if (recording.capture) {
      // A slow phone recorded the camera cleanly: read that clip now, with the same models as any uploaded clip
      const { recorder, chunks, mime } = recording.capture;
      setPhase('loading');
      void (async () => {
        try {
          await new Promise<void>((resolve) => {
            if (recorder.state === 'inactive') { resolve(); return; }
            recorder.onstop = () => resolve();
            recorder.stop();
          });
          // The person left the page while the clip was being closed: nothing to read, nothing to show
          if (!aliveRef.current) return;
          const type = mime.split(';')[0] || 'video/webm';
          const file = new File(chunks, type === 'video/mp4' ? 'session.mp4' : 'session.webm', { type });
          await analyseFileRef.current(file);
        } catch {
          // Never stay on "loading": go back to the start with a plain message
          if (!aliveRef.current) return;
          setPhase('idle');
          setNotice('We could not read that session. Please try again.');
        }
      })();
      return;
    }

    const fromFile = sourceRef.current === 'file';
    if (fromFile) {
      // An uploaded clip is read once: stop on its last analysed frame
      video.pause();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    // The view comes from the clip's own frames and is always used; the result card has a one-tap "Not right?".
    // A far read knows when contact was, so the view is read from the quiet stance before it (1.1 s to 0.4 s earlier)
    const onFar = farRef.current != null;
    const viewTiming = farRef.current?.contactAt != null ? { times: recording.times, contactTime: farRef.current.contactAt } : undefined;
    const picked = chooseView(recording.frames, video.videoWidth, video.videoHeight, forcedViewRef.current, viewTiming, onFar);
    if (farRef.current) {
      const d = detectView(recording.frames, video.videoWidth, video.videoHeight, viewTiming, true);
      viewLogRef.current = {
        decision: picked.kind === 'use' ? picked.view : picked.kind, source: picked.kind === 'use' ? picked.source : null, confident: d.confident,
        face: d.face, feet: Math.round(d.feet * 100) / 100, shoulders: Math.round(d.shoulders * 100) / 100, score: Math.round(d.score * 100) / 100,
        shoulderRatio: Math.round(d.ratio * 100) / 100, stanceFrames: d.frames,
      };
      if (new URLSearchParams(window.location.search).get('farlog') === '1') console.info('[far] view', JSON.stringify(viewLogRef.current));
    }
    if (picked.kind === 'use') {
      settingsRef.current = { ...settingsRef.current, view: picked.view };
      viewSourceRef.current = picked.source;
      setView(picked.view);
      setViewShown({ view: picked.view, source: picked.source });
    }
    // An uploaded clip sets Bowling or Batting and the hand from its own frames, so none of it is set before uploading.
    // Unclear frames keep what the player had saved. A correction on the result card is never overwritten.
    if (fromFile && !recording.live && farRef.current == null && !clipAutoDone.current) {
      clipAutoDone.current = true;
      const auto = autoDetectClip(recording.frames, video.videoWidth, video.videoHeight, { mode: settingsRef.current.mode, hand: settingsRef.current.hand });
      settingsRef.current = { ...settingsRef.current, mode: auto.mode, hand: auto.hand };
      setMode(auto.mode);
      setHand(auto.hand);
    }
    const { mode: m, hand: hd, shotType: choice, view: vw } = settingsRef.current;

    // A clip with several shots or deliveries in it is marked one at a time
    if (fromFile || recording.live) {
      const data = { frames: recording.frames, times: recording.times };
      const found = m === 'batting'
        ? splitShots(data.frames, data.times, video.videoWidth, video.videoHeight)
        : splitDeliveries(data.frames, data.times, hd, video.videoWidth, video.videoHeight);
      const note = clipReadNotice({ bulk: !!recording.bulk, cutShort: !!recording.cutShort, ballsFound: found.length });
      if (note) setNotice(note);
      const entries = found.slice(0, BULK_BALL_LIMIT).flatMap((win) => markWindow(data, win, settingsRef.current, video.videoWidth, video.videoHeight, lengthsRef.current) ?? []);
      if (entries.length >= 2) {
        if (recording.seen > 0 && recording.extra / recording.seen >= 0.3) {
          for (const entry of entries) {
            if (!entry.analysis.warnings.includes('more than one person')) {
              entry.analysis.warnings.push('more than one person');
              entry.analysis.confidence = capConfidence(entry.analysis.confidence, 'medium');
            }
          }
        }
        const first = bestAndWorst(entries.map((e) => e.overall))?.best ?? 0;
        coachCache.current.clear();
        replayRef.current = { frames: recording.frames, display: recording.display, world: recording.world, times: recording.times, seen: recording.seen, extra: recording.extra };
        setShots(entries);
        setLiveResult(!!recording.live);
        setPhase('done');
        presentShot(entries[first], first);
        // History keeps the best one in full and a line for each of the others
        announceClip(recording, video);
        void ensureTechSession();
        saveOtherBalls(entries, first);
        requestCoaching(entries[first].analysis, entries[first].shot, recording.frames.length, first, true, {
          shots: entries.map((e, i) => ({ number: i + 1, at: Math.round(e.time * 10) / 10, shotType: e.shot, overall: e.overall })),
          ...replayExtra(recording, video),
        });
        return;
      }
    }
    setShots(null);

    const read = m === 'batting' ? detectShot(recording.frames, video.videoWidth, video.videoHeight, { view: vw, hand: hd }) : null;
    const st: ShotType = m === 'batting' ? shotToScore(read, choice) : 'drive';
    setReading(read);
    const far = m === 'batting' && fromFile ? farRef.current : null;
    const metricsStart = performance.now();
    const ballStill = far?.still?.kind === 'ball' ? far.still : null;
    const bowlerPhases = far?.bowler?.length ? bowlerBattingPhases(far.bowler, ballStill?.time ?? far.contactAt ?? recording.times[recording.times.length - 1] ?? 0) : null;
    const outcome = analyseDetailed(recording.frames, m, hd, video.videoWidth, video.videoHeight, m === 'batting' ? st : undefined, vw, recording.times, { lengths: lengthsRef.current, farPlayerPx: far?.playerPx, panTimes: far?.panTimes, batRead: far?.bat ?? null, contactTime: ballStill?.time, ballPoint: ballStill?.ball ?? null, stanceFrom: bowlerPhases?.stance ?? null, liftAt: bowlerPhases?.lift ?? null });
    if (far && new URLSearchParams(window.location.search).get('farlog') === '1') {
      console.info('[far] contact', JSON.stringify(lastContactTrace));
      if (far.timing) {
        const metricsMs = Math.round(performance.now() - metricsStart);
        console.info('[far] timing', JSON.stringify({ ...far.timing, metricsMs, totalMs: far.timing.farMs + metricsMs, landmarkChecksum: far.checksum, fps: clipFpsRef.current.fps, preSlowed: clipFpsRef.current.preSlowed, view: viewLogRef.current, panFrames: far.panTimes.length, seeks: { ...seekStats }, firstKeptS: recording.times[0] ?? null }));
      }
      if (outcome.ok) console.info('[far] metrics', JSON.stringify({ eye: lastEyeTrace, bat: lastBatTrace, metrics: outcome.analysis.metrics.map((x) => ({ key: x.key, value: Math.round(x.value * 10) / 10, score: x.score, confidence: x.confidence, excused: !!x.excused, reason: x.clearReason ?? null })) }));
    }
    if (!outcome.ok) {
      setError(outcome.problem === 'no-action'
        ? `We could see a player but not a bowling action after the front foot landed. Check Bowling and ${hd === 'right' ? 'Right' : 'Left'}-handed, and that the clip includes the delivery.`
        : outcome.problem === 'feet-out-of-frame'
          ? 'Feet out of frame. Step back until your head and both feet are inside the picture.'
          : fromFile
            ? "We couldn't see a player clearly enough in that video. Use a clip with one person, head to ankles, in good light."
            : "We couldn't see your whole body clearly enough. Step back so head to ankles are in frame, and try again in better light.");
      if (fromFile) {
        // Take the clip off screen so the starting message is not drawn over it
        stopCamera();
        canvasRef.current?.getContext('2d')?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      setPhase(fromFile ? 'idle' : 'ready');
      return;
    }
    const { analysis } = outcome;
    // The still says whether the ball was seen on the bat; without that it is the swing's estimate, and is called so
    const still = far && settingsRef.current.mode === 'batting' ? farRef.current?.still ?? null : null;
    if (settingsRef.current.mode === 'batting') analysis.keyLabel = contactLabel(still);
    if (recording.seen > 0 && recording.extra / recording.seen >= 0.3 && !analysis.warnings.includes('more than one person')) {
      analysis.warnings.push('more than one person');
      analysis.confidence = capConfidence(analysis.confidence, 'medium');
    }
    // A far read is judged by the batter's height in source pixels; "Step closer" is for the live camera
    const framing = far ? null : framingPrompt(recording.frames[analysis.keyFrame], vw);
    if (framing && !analysis.warnings.includes(framing)) analysis.warnings.push(framing);
    setFramingHint(framing);
    const metrics = analysis.metrics;
    setFrameCount(analysis.framesSeen);
    setResults(metrics);
    setDetail({ ...analysis, pose: displayFramesOf(recording)[analysis.keyFrame], width: video.videoWidth, height: video.videoHeight, farPx: far?.playerPx, farNotice: far?.notice ?? null });
    replayRef.current = fromFile ? { frames: recording.frames, display: recording.display, world: recording.world, times: recording.times, seen: recording.seen, extra: recording.extra } : null;
    setZoomBox(fromFile ? clipZoomBox(recording.frames, farRef.current != null) : null);
    setZoomOn(true);
    setFrameAt(fromFile ? { index: analysis.keyFrame, total: recording.frames.length, key: analysis.keyFrame } : null);
    setPhase('done');

    // Phase stills for the lower-third and the analysis result, read from the landmarks already measured
    setPhaseStills([]);
    phaseTimesRef.current = [];
    stillCaptureRef.current = null;
    contactKindRef.current = still?.kind === 'ball' ? 'ball' : 'estimated';
    setReviewMoments(fromFile ? [{ key: 'key', label: 'Key position', at: recording.times[analysis.keyFrame] ?? 0 }] : []);
    if (fromFile && video.currentSrc) {
      const phases = settingsRef.current.mode === 'batting'
        ? phaseTimes(recording.frames, recording.times, analysis.keyFrame, still?.kind === 'ball' ? still.time : undefined, far?.bowler)
        : bowlingPhaseTimes(recording.frames, recording.times, hd, video.videoWidth, video.videoHeight);
      phaseTimesRef.current = phases;
      const weak = weakestMeasure(analysis.metrics);
      stillCaptureRef.current = { frames: recording.frames, times: recording.times, mode: settingsRef.current.mode, hand: hd, view: vw, metrics: analysis.metrics, highlight: highlightJoint(weak?.key, hd) };
      if (phases.length) setReviewMoments(phases.map((ph) => ({ key: ph.key === 'contact' || ph.key === 'release' ? 'key' : ph.key, label: ph.key === 'contact' ? 'Contact' : ph.label, at: ph.time })));
      void captureStills(video.currentSrc, phases, 480, stillCaptureRef.current).then(setPhaseStills).catch(() => setPhaseStills([]));
    }

    if (fromFile) {
      // Leave the clip paused on the key position with the skeleton drawn over it
      const canvas = canvasRef.current;
      const show = () => {
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const settings = settingsRef.current;
        drawPose(ctx, smoothOverlayFrame(displayFramesOf(recording), analysis.keyFrame), {
          clip: displayFramesOf(recording),
          mode: settings.mode, hand: settings.hand, view: settings.view,
          shot: settings.mode === 'batting' ? st : undefined,
          metrics: analysis.metrics, highlights: true,
        });
      };
      video.addEventListener('seeked', show, { once: true });
      video.currentTime = still?.kind === 'ball' ? still.time : recording.times[analysis.keyFrame];
    }

    // Written feedback, saved to history with the result
    announceClip(recording, video);
    void ensureTechSession();
    requestCoaching(analysis, m === 'batting' ? st : undefined, recording.frames.length, null, true, replayExtra(recording, video));
    // The refine step re-reads key frames on the whole frame, which would overwrite a far read's landmarks
  }, [stopCamera, presentShot, requestCoaching, announceClip, ensureTechSession, saveOtherBalls]);

  // One frame: read the body, draw it, and feed the recording. Awaited, so the loop below never starts a second read before this one ends.
  const readFrame = useCallback(async (video: HTMLVideoElement, canvas: HTMLCanvasElement, landmarker: RtmLandmarker) => {
    const frameTime = video.currentTime;
    const now = performance.now();
    const result = await landmarker.detect(video);
    if (landmarkerRef.current !== landmarker) return;
    // How fast this phone reads: decided once, from the first few seconds, and kept for the session
    // Frames with nobody in them are fast and would make a slow phone look quick, so only reads that found a person count
    if (sourceRef.current === 'camera' && !slowRef.current && result.landmarks.length > 0 && msRef.current.length < 40) {
      msRef.current.push(landmarker.lastMs);
      if (keepsUp(msRef.current) === false) {
        slowRef.current = true;
        setSlowDevice(true);
      }
    }
    const ctx = canvas.getContext('2d');
    const pose = choosePose(result.landmarks, trackedPose.current, video.videoWidth, video.videoHeight) as NormalizedLandmark[] | null;
    if (pose) trackedPose.current = pose;
    if (pose && sizingRef.current) sizeFrames.current.push(pose);
    // Film: the first seconds of stance decide the camera view, and it stays that way for the session
    const probe = liveProbe.current;
    if (pose && sourceRef.current === 'camera' && !probe.locked && !sizingRef.current) {
      if (!probe.t0) probe.t0 = now;
      probe.frames.push(pose);
      if (now - probe.t0 >= 3000 && probe.frames.length >= 8) {
        probe.locked = true;
        const c = chooseView(probe.frames, video.videoWidth, video.videoHeight, forcedViewRef.current);
        if (c.kind === 'use') {
          settingsRef.current = { ...settingsRef.current, view: c.view };
          viewSourceRef.current = c.source;
          setView(c.view);
          setViewShown({ view: c.view, source: c.source });
        }
      }
    }
    if (sourceRef.current === 'camera') {
      const hint = framingPrompt(pose, settingsRef.current.view);
      setFramingHint((current) => (current === hint ? current : hint));
    }
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (pose) drawPose(ctx, pose, { mode: settingsRef.current.mode, hand: settingsRef.current.hand, view: settingsRef.current.view });
    }

    const recording = recordingRef.current;
    if (recording) {
      if (result.landmarks.length > 0) recording.seen += 1;
      if (result.people > 1) recording.extra += 1;
      if (pose) {
        recording.frames.push(pose);
        recording.world?.push(worldFor());
        recording.times.push(frameTime);
      }
      if (recording.live) {
        // One look every half second is enough for a counter and keeps the camera loop light
        if (now - liveTickRef.current >= 500) {
          liveTickRef.current = now;
          const { mode: liveMode, hand: liveHand } = settingsRef.current;
          const count = settledBalls(recording.frames, recording.times, video.videoWidth, video.videoHeight, liveMode, liveHand).length;
          setBallCount((current) => (count > current ? count : current));
          if (count >= MAX_BALLS) finishRecording();
        }
      } else if (recording.limitSec == null) {
        setSecondsLeft(Math.max(0, Math.ceil((recording.until - now) / 1000)));
        if (now >= recording.until) finishRecording();
      } else if (video.currentTime >= recording.limitSec) {
        recording.cutShort = videoWasCut(video.duration, recording.limitSec);
        finishRecording();
      }
    }

    const session = sessionRef.current;
    if (session?.current) {
      session.current.totalFrames += 1;
      if (pose) session.current.frames.push(pose);
      if (now - session.current.startedAt >= SEGMENT_SECONDS * 1000) {
        const { mode: m, hand: hd, shotType: st, view: vw } = settingsRef.current;
        finishSegment(session, session.current, m, hd, now, st, vw);
        session.current = startSegment(session, now);
      }
    }
  }, [finishRecording]);

  const startLoop = useCallback(() => {
    const tick = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = landmarkerRef.current;
      const recording = recordingRef.current;

      if (recording?.capture) {
        // A slow phone is only recording: nothing is read until the clip is done, then it is read right after
        const now = performance.now();
        if (!recording.live) {
          setSecondsLeft(Math.max(0, Math.ceil((recording.until - now) / 1000)));
          if (now >= recording.until) finishRecording();
        }
      } else if (video && canvas && landmarker && !busyRef.current && video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
        if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;
        busyRef.current = true;
        readFrame(video, canvas, landmarker)
          .catch((err) => console.info(`[rtm] frame read failed: ${err instanceof Error ? err.message : String(err)}`))
          .finally(() => { busyRef.current = false; });
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, [finishRecording, readFrame]);

  useEffect(() => { analyseFileRef.current = analyseFile; });

  async function loadLandmarker() {
    if (landmarkerRef.current) return;
    landmarkerRef.current = await RtmLandmarker.create();
  }

  async function retake() {
    setResults(null);
    setDetail(null);
    setShots(null);
    setShotPick(0);
    setCoaching({ state: 'idle' });
    setFramingHint(null);
    setFrameAt(null);
    replayRef.current = null;
    videoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await startCamera(facing);
  }

  async function startCamera(useFacing: 'user' | 'environment' = facing) {
    setError(null);
    setPhase('loading');
    stopCamera();
    sourceRef.current = 'camera';
    setSource('camera');
    try {
      await loadLandmarker();
      msRef.current = [];
      slowRef.current = false;
      setSlowDevice(false);
      landmarkerRef.current?.reset();

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: useFacing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        setError('The camera view is not ready. Refresh the page and try again.');
        setPhase('idle');
        return;
      }
      video.srcObject = stream;
      await video.play();
      lastVideoTimeRef.current = -1;

      const mimeType = HIGHLIGHT_UPLOAD_ENABLED ? pickMimeType() : null;
      if (mimeType) {
        const now = performance.now();
        const session: Session = {
          stream, mimeType, width: video.videoWidth, height: video.videoHeight, startedAt: now,
          current: null, pending: [], best: [], segments: 0,
        };
        session.current = startSegment(session, now);
        sessionRef.current = session;
      }

      setHighlights('idle');
      startLoop();
      setPhase('ready');
    } catch (err) {
      stopCamera();
      const denied = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      setError(denied
        ? 'Camera access was blocked. Allow camera access in your browser settings and try again.'
        : `Couldn't start motion analysis: ${err instanceof Error ? err.message : 'unknown error'}`);
      setPhase('idle');
    }
  }

  // Swaps between the selfie and back cameras. Any highlight session in progress is dropped.
  function flipCamera() {
    const next = facing === 'user' ? 'environment' : 'user';
    setFacing(next);
    setResults(null);
    void startCamera(next);
  }

  // Runs the same body tracking over a clip from the player's device. Nothing is uploaded:
  // the video is read on the device, and only the scores are saved.
  async function analyseFile(file: File, bulk = false) {
    setError(null);
    setResults(null);
    setDetail(null);
    setShots(null);
    setCoaching({ state: 'idle' });
    setCompare({ state: 'idle' });
    replayRef.current = null;
    farRef.current = null;
    setZoomBox(null);
    // Some phones hand over a clip with no type at all, so the file name is checked too
    const isVideo = file.type.startsWith('video/') || (!file.type && /\.(mp4|mov|m4v|webm|3gp|avi|mkv)$/i.test(file.name));
    if (!isVideo) {
      setError('Choose a video file.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('That video is too large. Trim it to the part of the session you want checked (under 500 MB).');
      return;
    }
    setProgress(null);
    setFrameAt(null);
    setNotice(null);
    stopCamera();
    canvasRef.current?.getContext('2d')?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    sourceRef.current = 'file';
    setSource('file');
    setPhase('loading');
    // Reads bytes of the file only; the video and the analysis are not touched, and the upload is never held back
    setClipFps(null);
    setClipPreSlowed(false);
    clipFpsRef.current = { fps: null, preSlowed: false };
    void readFileClipInfo(file).then((info) => {
      setClipFps(info.fps);
      setClipPreSlowed(info.preSlowed);
      clipFpsRef.current = { fps: info.fps, preSlowed: info.preSlowed };
      if (info.fps != null) console.info(`[far] fps ${info.fps.toFixed(2)} (file index)${info.preSlowed ? ', saved already slowed' : ''}`);
    });
    try {
      // A batting clip is read by the far path with its own models; the other modes use the shared RTM reader
      if (settingsRef.current.mode !== 'batting') await loadLandmarker();
      landmarkerRef.current?.reset();
      const video = videoRef.current;
      if (!video) {
        setError('The clip player is not ready. Refresh the page and try again.');
        setPhase('idle');
        return;
      }
      const url = URL.createObjectURL(file);
      fileUrlRef.current = url;
      video.srcObject = null;
      // Phones only let a clip start by itself when it is silent and plays inside the page.
      // Set as attributes as well as properties: some browsers only look at one of them.
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', 'true');
      video.setAttribute('autoplay', '');
      video.src = url;
      video.onended = () => finishRecording();
      await clipReady(video);
      await settleDuration(video);
      if (Number.isFinite(video.duration) && video.duration > 0 && video.duration < MIN_CLIP_SECONDS) {
        throw new Error('too-short');
      }
      // Every clip is read by stepping through it: the models read slower than it plays, and it needs no play() permission
      await readBySeeking(video, bulk);
    } catch (err) {
      stopCamera();
      setProgress(null);
      setError(clipError(err));
      setPhase('idle');
    }
  }

  // Reads a clip without playing it: moves through it a frame at a time and reads the pose at
  // each stop. Slower than playing, but it needs no permission from the phone and misses nothing.
  async function readBySeeking(video: HTMLVideoElement, bulk: boolean) {
    const landmarker = landmarkerRef.current;
    const canvas = canvasRef.current;
    if ((!landmarker && settingsRef.current.mode !== 'batting') || !canvas || !Number.isFinite(video.duration) || video.duration <= 0) throw new Error('unreadable');
    const limitSec = readWindowMs(bulk) / 1000;
    forcedViewRef.current = null; viewSourceRef.current = null; setViewShown(null); clipAutoDone.current = false; setShowFix(false);
    const recording: ClipFrames = { until: Infinity, frames: [], world: [], times: [], seen: 0, extra: 0, limitSec, bulk };
    recordingRef.current = recording;
    // Seeking onto the last frame fires 'ended', which would finish the recording half way through the read
    const endedHandler = video.onended;
    video.onended = null;
    try {
      await readClipBySeeking(video, landmarker, canvas, recording);
    } finally {
      video.onended = endedHandler;
    }
  }

  async function readClipBySeeking(
    video: HTMLVideoElement, landmarker: RtmLandmarker | null, canvas: HTMLCanvasElement,
    recording: ClipFrames,
  ) {
    setProgress(0);
    setPhase('recording');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    // The far read keeps the end and step it was measured with: the first three minutes, a thirtieth of a second or
    // end / 2400. The normal read below takes the window and step from clip-read, which for a single clip are the same numbers.
    const farEnd = Math.min(video.duration, SINGLE_CLIP_READ_MS / 1000);
    const farStep = Math.max(1 / 30, farEnd / 2400);
    // Batting uploads are read by the RTM far path (RTMDet to find people, RTMPose-m on the batter's crop). It has no other model to fall back to:
    // when it cannot give a confident read the person is told why and can try again.
    if (settingsRef.current.mode === 'batting') {
      seekStats.count = 0; seekStats.waitedForSeeked = 0; seekStats.maxDeltaMs = 0;
      const far = await readFarClip({
        video, end: farEnd, step: farStep, seekTo: (v, time, wait) => seekGuarded(v, time, wait),
        isCancelled: () => recordingRef.current !== recording,
        onProgress: setProgress,
      });
      if (recordingRef.current !== recording) return;
      if (!far || far.unsure || far.frames.length === 0) console.info(`[far] no read: ${far ? (far.unsure ? 'batter not picked with confidence' : 'no frames') : (lastFarFailure ?? 'unknown')}`);
      if (far && !far.unsure && far.frames.length > 0) {
        recording.frames.push(...(far.frames as NormalizedLandmark[][]));
        recording.display = far.displayFrames as NormalizedLandmark[][];
        recording.times.push(...far.times);
        recording.seen = far.seen;
        recording.extra = far.extra;
        farRef.current = { playerPx: far.playerPx, panTimes: far.panTimes, notice: far.notice, timing: far.timing, checksum: far.checksum, bowler: far.bowler };
        if (far.notice) setNotice(far.notice);
        // No camera view toggle exists, so the far read takes the view from its own frames, as the normal read does.
        {
          const early = chooseView(recording.frames, video.videoWidth, video.videoHeight, forcedViewRef.current, undefined, true);
          if (early.kind === 'use') settingsRef.current = { ...settingsRef.current, view: early.view };
        }
        // The bat is read from the picture around contact. Contact is found first with the bat left unread (it does
        // not take part in finding contact), then the video is looked at for the bat line.
        try {
          const { mode: bm, hand: bh, shotType: bchoice, view: bview } = settingsRef.current;
          if (bm === 'batting') {
            const first = detectShot(recording.frames, video.videoWidth, video.videoHeight, { view: bview, hand: bh });
            const firstOutcome = analyseDetailed(recording.frames, bm, bh, video.videoWidth, video.videoHeight, shotToScore(first, bchoice), bview, recording.times, { lengths: lengthsRef.current, farPlayerPx: far.playerPx, panTimes: far.panTimes });
            const at = lastContactTrace?.time;
            if (firstOutcome.ok && at != null && farRef.current) {
              farRef.current.contactAt = at;
              farRef.current.bat = await readBat({
                video, contactTime: at, seekTo: (v, t, wait) => seekGuarded(v, t, wait),
                frames: recording.frames, times: recording.times, batterPx: far.playerPx, hand: bh,
                log: new URLSearchParams(window.location.search).get('farlog') === '1',
              });
              // The swing only narrows the search: every frame around it is looked at for the ball touching the measured bat
              farRef.current.still = await scanContact({
                video, estimate: at, seekTo: (v, t, wait) => seekGuarded(v, t, wait),
                frames: recording.frames, times: recording.times, batterPx: far.playerPx, fps: clipFpsRef.current.fps,
                log: new URLSearchParams(window.location.search).get('farlog') === '1',
              });
            }
          }
        } catch (err) { console.info(`[far] bat read failed: ${err instanceof Error ? err.message : String(err)}`); }
        setProgress(null);
        finishRecording();
        return;
      }
      setProgress(null);
      setError(far?.unsure
        ? 'We could not tell which player is the batter. Trim the clip to the batter, or film with only the batter in the middle of the shot, and try again.'
        : (lastFarFailure ?? '').includes(MODEL_UNAVAILABLE)
          ? 'The body model could not be loaded. Check your connection and try again in a minute.'
          : far
            ? 'We could not see the batter clearly enough in that clip. Film from a spot where the whole batter is in shot, and try again.'
            : 'We could not read that clip. Try it again, or use a clip filmed on your phone.');
      setPhase('idle');
      return;
    }
    if (!landmarker) throw new Error('unreadable');
    const end = Math.min(video.duration, recording.limitSec ?? SINGLE_CLIP_READ_MS / 1000);
    const step = seekStepSeconds(end, recording.bulk ?? false);
    for (let time = 0; time < end; time += step) {
      await seekTo(video, time);
      // Someone started the camera or chose another clip while this one was being read
      if (recordingRef.current !== recording) return;
      const found = await landmarker.detect(video);
      if (recordingRef.current !== recording) return;
      const pose = choosePose(found.landmarks, trackedPose.current, video.videoWidth, video.videoHeight) as NormalizedLandmark[] | null;
      if (pose) trackedPose.current = pose;
      if (found.landmarks.length > 0) recording.seen += 1;
      if (found.people > 1) recording.extra += 1;
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (pose) drawPose(ctx, pose, { mode: settingsRef.current.mode, hand: settingsRef.current.hand, view: settingsRef.current.view });
      }
      if (pose) {
        recording.frames.push(pose);
        recording.world?.push(worldFor());
        recording.times.push(time);
      }
      setProgress(Math.round((time / end) * 100));
    }
    recording.cutShort = videoWasCut(video.duration, end);
    setProgress(null);
    finishRecording();
  }

  // Ends the session: waits for the balls still being saved, writes the report, and opens it
  async function endSession() {
    const id = techSessionRef.current;
    if (!id || ending) return;
    setEnding(true);
    const until = Date.now() + 20000;
    while (pendingSaves.current > 0 && Date.now() < until) await new Promise((r) => setTimeout(r, 200));
    try {
      const res = await fetch(`/api/analysis/sessions/${id}/finish`, { method: 'POST' });
      if (res.ok) {
        techSessionRef.current = null;
        window.location.assign(`/sessions/${id}`);
        return;
      }
      toast.error(res.status === 409 ? 'Nothing was saved in this session yet.' : 'Could not end the session. Try again.');
    } catch {
      toast.error('Could not end the session. Try again.');
    }
    setEnding(false);
  }

  // A clip is on screen and has been analysed
  const clipLoaded = () => sourceRef.current === 'file' && replayRef.current !== null && phase === 'done';

  // Marks the clip on screen again with new settings, without uploading it again
  function reanalyse(settings: { mode: Mode; hand: Hand; view: View; shotType: ShotChoice }) {
    const data = replayRef.current;
    if (!data) return;
    settingsRef.current = settings;
    recordingRef.current = { until: 0, frames: data.frames, display: data.display, world: data.world, times: data.times, seen: data.seen, extra: data.extra };
    finishRecording();
  }

  // Bowling and batting need different clips: changing discipline clears the clip and asks for a new one
  function changeMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setResults(null);
    if (sourceRef.current !== 'file') return;
    stopCamera();
    canvasRef.current?.getContext('2d')?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setShots(null);
    setDetail(null);
    setReading(null);
    setFrameAt(null);
    setCoaching({ state: 'idle' });
    setCompare({ state: 'idle' });
    setPhase('idle');
    setNotice(`That clip was analysed as ${mode}. Upload a ${next} video to analyse ${next}.`);
  }

  function changeHand(next: Hand) {
    setHand(next);
    if (clipLoaded()) reanalyse({ mode, hand: next, view, shotType });
    else setResults(null);
  }

  // "Not right?" on Bowling or Batting: score the clip on screen again as the other discipline, without uploading it again
  function correctMode() {
    const next = otherMode(mode);
    setMode(next);
    if (clipLoaded()) reanalyse({ mode: next, hand, view, shotType });
  }

  // "Not right?": score again with the other view, and keep a note that the detector was corrected
  function correctView() {
    const next = flipView(view);
    forcedViewRef.current = { view: next, source: 'corrected' };
    setView(next);
    if (clipLoaded()) reanalyse({ mode, hand, view: next, shotType });
  }

  // Picking a shot type. With a session on screen it corrects the shot being looked at; with a
  // single clip it marks the clip again as that shot.
  function changeShot(next: ShotChoice) {
    setShotType(next);
    const data = replayRef.current;
    const video = videoRef.current;
    if (!clipLoaded() || !data || !video) {
      setReading(null);
      setResults(null);
      return;
    }
    if (!shots) {
      reanalyse({ mode, hand, view, shotType: next });
      return;
    }
    const again = markWindow(data, shots[shotPick].win, { mode, hand, view, shotType: next }, video.videoWidth, video.videoHeight, lengthsRef.current);
    if (!again) return;
    coachCache.current.delete(shotPick);
    setShots(shots.map((e, i) => (i === shotPick ? again : e)));
    pickShot(again, shotPick);
  }

  // Adds a shot or delivery the software missed, at the frame on screen
  function markHere() {
    const data = replayRef.current;
    const video = videoRef.current;
    const index = frameAt?.index;
    if (!data || !video || index === null || index === undefined) return;
    const entry = markWindow(data, windowAround(data.times, index, mode), { mode, hand, view, shotType }, video.videoWidth, video.videoHeight, lengthsRef.current);
    if (!entry) {
      toast('We could not see the player clearly enough around that frame.');
      return;
    }
    const next = [...(shots ?? []), entry].sort((a, b) => a.time - b.time);
    coachCache.current.clear();
    setShots(next);
    pickShot(entry, next.indexOf(entry));
  }

  // Takes out something that was not really a shot
  function removeShot(index: number) {
    if (!shots || shots.length <= 1) return;
    const next = shots.filter((_, i) => i !== index);
    coachCache.current.clear();
    setShots(next);
    const show = Math.min(index === shotPick ? 0 : shotPick > index ? shotPick - 1 : shotPick, next.length - 1);
    pickShot(next[show], show);
  }

  // A shot in the list was tapped: show it and fetch its written feedback
  function pickShot(entry: ShotEntry, index: number) {
    presentShot(entry, index);
    requestCoaching(entry.analysis, entry.shot, entry.analysis.framesSeen, index, false);
  }

  // Holds the clip on one analysed frame with its skeleton, for going through an action a frame at a time
  function showFrame(index: number) {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const data = replayRef.current;
    if (!video || !canvas || !data || data.frames.length === 0) return;
    const at = Math.max(0, Math.min(data.frames.length - 1, index));
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    video.pause();
    setReplaying(false);
    setFrameAt((current) => (current ? { ...current, index: at } : current));
    const draw = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const key = frameAt?.key;
      const near = key != null && highlightsVisible(data.times[at] ?? 0, data.times[key] ?? 0);
      drawPose(ctx, smoothOverlayFrame(displayFramesOf(data), at, data.times), {
        clip: displayFramesOf(data),
        mode, hand, view, shot: mode === 'batting' ? (shots?.[shotPick]?.shot ?? (shotType === 'auto' ? reading?.shot : shotType)) : undefined,
        metrics: results ?? undefined, highlights: near || at === key, badge: data.times[at],
      });
    };
    if (Math.abs(video.currentTime - data.times[at]) < 0.001) draw();
    else {
      video.addEventListener('seeked', draw, { once: true });
      video.currentTime = data.times[at];
    }
  }

  // Plays an analysed clip again with the skeleton drawn over it, from the poses already found
  function replay(rate: number) {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const data = replayRef.current;
    if (!video || !canvas || !data) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    let cursor = 0;
    const tick = () => {
      const ctx = canvas.getContext('2d');
      const time = video.currentTime;
      while (cursor < data.times.length - 1 && data.times[cursor + 1] <= time) cursor++;
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Only draw a pose that belongs to this moment of the clip
        if (Math.abs(data.times[cursor] - time) < 0.12) {
          const key = frameAt?.key;
          const near = key != null && highlightsVisible(time, data.times[key] ?? time);
          drawPose(ctx, smoothOverlayFrame(displayFramesOf(data), cursor, data.times), {
            clip: displayFramesOf(data),
            mode, hand, view, shot: mode === 'batting' ? (shots?.[shotPick]?.shot ?? (shotType === 'auto' ? reading?.shot : shotType)) : undefined,
            metrics: results ?? undefined, highlights: near, badge: time,
          });
        }
      }
      const lastTime = data.times[data.times.length - 1];
      if (video.ended || video.paused || time > lastTime + 0.1) {
        video.pause();
        rafRef.current = null;
        setReplaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    video.onended = null;
    video.playbackRate = rate;
    video.currentTime = 0;
    setReplaying(true);
    setFrameAt((current) => (current ? { ...current, index: null } : current));
    video.play().then(() => {
      rafRef.current = requestAnimationFrame(tick);
    }).catch(() => setReplaying(false));
  }

  function beginRecording() {
    setError(null);
    setResults(null);
    setSecondsLeft(RECORD_MS / 1000);
    setDetail(null);
    setShots(null);
    setCoaching({ state: 'idle' });
    setCompare({ state: 'idle' });
    setCountdown(null);
    forcedViewRef.current = null; viewSourceRef.current = null; setViewShown(null); clipAutoDone.current = false; setShowFix(false);
    const live = liveNext;
    setLiveResult(false);
    setBallCount(0);
    liveTickRef.current = 0;
    const recording: ClipFrames = { until: live ? Number.POSITIVE_INFINITY : performance.now() + RECORD_MS, live, frames: [], world: [], times: [], seen: 0, extra: 0 };
    const mime = slowRef.current ? pickMimeType() : null;
    const stream = streamRef.current;
    if (mime && stream) {
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
      recorder.start(1000);
      recording.capture = { recorder, chunks, mime };
    }
    recordingRef.current = recording;
    setPhase('recording');
  }

  function startSizeCheck() {
    sizeFrames.current = [];
    sizingRef.current = true;
    setSizing(true);
    if (sizeTimer.current) window.clearTimeout(sizeTimer.current);
    sizeTimer.current = window.setTimeout(() => {
      sizingRef.current = false;
      setSizing(false);
      const video = videoRef.current;
      if (sizeFrames.current.length >= 5 && video) {
        lengthsRef.current = estimateBoneLengths(sizeFrames.current, video.videoWidth || 1, video.videoHeight || 1);
      }
    }, 2000);
  }

  function skipSizeCheck() {
    sizingRef.current = false;
    setSizing(false);
    sizeFrames.current = [];
    if (sizeTimer.current) window.clearTimeout(sizeTimer.current);
  }

  function startRecording() {
    if (countdown !== null) return;
    setCountdown(3);
    let left = 3;
    const timer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(timer);
        beginRecording();
      } else setCountdown(left);
    }, 1000);
  }

  function turnOff() {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session?.current) {
      finishSegment(session, session.current, mode, hand, undefined, mode === 'batting' ? shotType : undefined, view);
      session.current = null;
    }
    stopCamera();
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setPhase('idle');
    if (HIGHLIGHT_UPLOAD_ENABLED && session) void saveHighlights(session);
  }

  async function saveHighlights(session: Session) {
    if (!HIGHLIGHT_UPLOAD_ENABLED) return;
    await Promise.all(session.pending);
    if (session.best.length === 0) {
      if (session.segments > 0) toast('No highlight clips this time. Keep your whole body in frame to get a reel.');
      return;
    }

    setHighlights('uploading');
    const toastId = toast.loading('Uploading session… generating highlights');
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Sign in to save highlights');
      // Under 13: a parent or guardian says yes first. The server and the storage policy enforce this too.
      const gate = await fetch('/api/academy/v1/consent').then((r) => (r.ok ? r.json() : null)).catch(() => null) as { needed?: boolean } | null;
      if (gate?.needed) throw new Error('A parent or guardian needs to say yes before this clip is saved. Open Academy to give consent.');

      const contentType = session.mimeType.split(';')[0];
      const extension = contentType === 'video/mp4' ? 'mp4' : 'webm';
      const folder = `${user.id}/${Date.now()}`;
      const clips = await Promise.all(session.best.map(async (clip, i) => {
        const path = `${folder}/clip-${i + 1}.${extension}`;
        const { error: uploadError } = await supabase.storage.from(HIGHLIGHTS_BUCKET).upload(path, clip.blob, { contentType });
        if (uploadError) throw new Error(uploadError.message);
        return { path, score: clip.score, start_sec: clip.start_sec, end_sec: clip.end_sec };
      }));

      const res = await fetch('/api/highlights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...consent.getHeaders() },
        body: JSON.stringify({ mode, clips }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Couldn't save highlights");

      toast.success('Highlights ready', { id: toastId });
      setHighlights('ready');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save highlights", { id: toastId });
      setHighlights('idle');
    }
  }

  const cameraOn = source === 'camera' && (phase === 'ready' || phase === 'recording' || phase === 'done');
  const fileShown = source === 'file' && (phase === 'recording' || phase === 'done');
  // The panel is on screen from the moment there is something to draw; the canvas always exists so reads can draw into it
  const showSkeleton = cameraOn || fileShown || phase === 'loading';
  // No camera and no clip yet: the empty state with its instructions
  const idleView = !cameraOn && !fileShown && !(source === 'file' && phase === 'loading');
  // The clean clip and the skeleton panel share the clip's real shape, so neither is letterboxed. Portrait clips sit side by side at every
  // width; landscape clips stack compactly on a phone (side by side from sm) so a 16:9 clip is not squashed.
  const portrait = aspect < 1;
  const panelAspect = aspect;
  const panelCap = portrait ? 'max-h-[55vh] sm:max-h-[70vh]' : 'max-h-[30vh] sm:max-h-[70vh]';
  // The selfie camera is shown as a mirror; the back camera and uploaded clips are shown as filmed
  const mirrored = source === 'camera' && facing === 'user';
  const overall = results ? overallScore(results) : null;
  // Which of a session's shots to point out, and a plain name for a shot ("pull / hook")
  const pick = shots ? bestAndWorst(shots.map((e) => e.overall)) : null;
  const name = (i: number) => {
    const e = shots?.[i];
    if (!e) return '';
    return e.shot ? `shot ${i + 1}, a ${SHOT_TYPE_LABELS[e.shot].toLowerCase()}` : `ball ${i + 1}`;
  };

  return (
    <div className="aw v8-studio space-y-6">
      {consent.gate}
      {tab === 'pose' && (
        <p className="text-sm" style={{ color: '#3d4440' }}>Film or upload a clip to see your technique. Clips stay on this phone.</p>
      )}

      {tab === 'net' && !poseOnly && <NetLabClient />}

      {/* Pose tab — existing content */}
      {tab === 'pose' && <>
      <FilmGuide open={guideOpen} focus={guideFocus} onClose={closeGuide} />
      {process.env.NODE_ENV === 'development' && (
        <form action={seedDemoHighlights}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-700 px-4 py-3 text-sm">
          <span className="text-neutral-400">Dev only: add a sample reel without recording.</span>
          <Button type="submit" variant="secondary" size="sm">Skip to highlights (dev)</Button>
        </form>
      )}

      {highlights === 'ready' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
          style={{ borderColor: 'rgba(198,255,26,0.3)', background: 'rgba(198,255,26,0.08)' }}>
          <span className="font-medium text-white">Highlights ready</span>
          <Link href="/highlights" className="font-semibold hover:underline" style={{ color: GOLD }}>View your reel <ArrowRight aria-hidden size={16} className="inline" /></Link>
        </div>
      )}

      {techSession && (
        <SessionBar balls={techSession.balls} ending={ending} busy={busy}
          onAdd={() => consent.run(() => fileInputRef.current?.click())} onEnd={endSession} />
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Toggle label="Discipline" value={mode} onChange={changeMode}
          disabled={phase === 'recording'}
          options={[{ value: 'bowling', label: 'Bowling' }, { value: 'batting', label: 'Batting' }]} />
        <Toggle label="Handedness" value={hand} onChange={changeHand}
          disabled={phase === 'recording'}
          options={[{ value: 'right', label: 'Right-handed' }, { value: 'left', label: 'Left-handed' }]} />
      </div>

      {viewShown && (
        <div className="-mt-3 text-sm text-neutral-300" aria-live="polite">
          <p className="flex flex-wrap items-center gap-x-2">
            <span>{modeLabel(mode)} · {handLabel(hand)} · {viewLabel(viewShown.view).replace(/^./, (c) => c.toUpperCase())}</span>
            {clipLoaded() && (
              <button type="button" onClick={() => setShowFix((v) => !v)} aria-expanded={showFix} className="font-medium text-[#10251E] underline-offset-2 hover:underline">Not right?</button>
            )}
          </p>
          {clipLoaded() && showFix && (
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Correct what was detected">
              <button type="button" onClick={correctMode} className="rounded-full border border-white/15 px-3 py-1.5 text-neutral-100 hover:border-[#C6FF1A]/60" style={{ minHeight: 36 }}>Switch to {modeLabel(otherMode(mode))}</button>
              <button type="button" onClick={() => changeHand(otherHand(hand))} className="rounded-full border border-white/15 px-3 py-1.5 text-neutral-100 hover:border-[#C6FF1A]/60" style={{ minHeight: 36 }}>Switch to {handLabel(otherHand(hand))}</button>
              <button type="button" onClick={correctView} className="rounded-full border border-white/15 px-3 py-1.5 text-neutral-100 hover:border-[#C6FF1A]/60" style={{ minHeight: 36 }}>Switch to {viewLabel(flipView(view)).replace(/^./, (c) => c.toUpperCase())}</button>
            </div>
          )}
        </div>
      )}

      {/* Shot type selector — batting only */}
      {mode === 'batting' && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-500">Shot type</p>
          <div className="flex flex-wrap gap-2">
            {([['auto', 'Auto'], ...Object.entries(SHOT_TYPE_LABELS)] as [ShotChoice, string][]).map(([key, label]) => {
              const active = shotType === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={phase === 'recording'}
                  onClick={() => changeShot(key)}
                  className="rounded-lg border px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    borderColor: active ? '#10251E' : 'rgba(16,18,17,0.18)',
                    background:  active ? '#C6FF1A' : '#ffffff',
                    color:       active ? '#0A1024' : '#3d4440',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-neutral-500">
            {shotType === 'auto'
              ? 'On Auto, the shot is worked out from your clip. Each shot is scored against its own ideal positions.'
              : 'Each shot is scored against its own ideal positions: a pull and a drive are not judged the same way.'}
          </p>
        </div>
      )}

      <Card data-aw="stage">
        {/* With the skeleton showing, the clean clip is always on the left and the skeleton on the right, at every width, with one shared shape so the two heights match */}
        <div className={`mx-auto grid w-full items-stretch ${showSkeleton ? (portrait ? 'grid-cols-2 gap-2 sm:gap-3' : 'grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3') : 'gap-3'}`}
          style={{ maxWidth: showSkeleton ? `calc(2 * 70vh * ${panelAspect} + 0.75rem)` : `calc(70vh * ${aspect})` }}>
        <div data-aw="media" className={`relative w-full rounded-[10px] bg-[#101211] ring-1 ring-white/10 ${idleView ? 'min-h-[20rem] overflow-visible' : `overflow-hidden ${showSkeleton ? panelCap : 'max-h-[70vh]'}`}`}
          style={idleView ? undefined : { aspectRatio: String(showSkeleton ? panelAspect : aspect) }}>
          {/* Mirrored so it behaves like a mirror; landmarks are computed on the unmirrored frame. The picture is never drawn on: the skeleton has its own panel. */}
          {/* Nothing to show yet: the video stays out of sight so iOS Safari and the Expo web view cannot draw their native play button over the instructions. The ref is kept so a camera or an upload can attach to it. */}
          <video ref={videoRef} playsInline muted autoPlay aria-hidden={idleView || undefined} tabIndex={-1} className="absolute inset-0 h-full w-full object-contain"
            // iOS Safari and the Expo web view only autoplay a silent clip that stays inside the page.
            {...{ 'webkit-playsinline': 'true' }}
            onLoadedMetadata={(event) => {
              const { videoWidth, videoHeight } = event.currentTarget;
              if (videoWidth && videoHeight) setAspect(videoWidth / videoHeight);
            }}
            style={idleView ? { visibility: 'hidden', pointerEvents: 'none' } : zoomBox && zoomOn && fileShown && phase === 'done' ? zoomStyle(zoomBox, mirrored) : { transform: mirrored ? 'scaleX(-1)' : undefined }} />

          {idleView && (
            <div className="relative flex min-h-[20rem] flex-col items-center justify-center gap-3 px-6 py-8 text-center">
              <span className="text-4xl" aria-hidden><Glyph e="direct-hit" /></span>
              {notice && <p className="max-w-sm text-sm font-medium text-white">{notice}</p>}
              <p className="max-w-sm text-sm text-neutral-400">
                Set your phone or laptop level and steady, step back so your whole body is in frame, then start the camera.
                Or upload a clip you have already filmed.
              </p>
              <FilmTipList compact />
            </div>
          )}

          {source === 'camera' && framingHint && (phase === 'ready' || phase === 'recording' || countdown !== null) && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-3">
              <p className="rounded-full bg-black/70 px-3 py-1 text-center text-sm font-medium text-white">{sizing ? 'Hold a T-pose' : framingHint}</p>
            </div>
          )}

          {source === 'camera' && slowDevice && (phase === 'ready' || phase === 'recording') && (
            <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-center px-3">
              <p className="rounded-full bg-black/70 px-3 py-1 text-center text-sm font-medium text-white">
                {phase === 'recording' ? 'Recording. Your clip is read when you finish.' : 'This phone records first, then reads your clip.'}
              </p>
            </div>
          )}

          {countdown !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-7xl font-bold text-white" aria-live="assertive">
              {countdown}
            </div>
          )}


          {phase === 'recording' && (
            <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1 text-sm font-medium">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full" style={{ background: CRIMSON }} aria-hidden />
              {source === 'file' ? `Analysing your video…${progress !== null ? ` ${progress}%` : ''}` : liveNext ? <span key={ballCount} className="ball-pop">{ballCount === 0 ? `Ready · ${MAX_BALLS} balls` : `Ball ${ballCount} of ${MAX_BALLS}`}</span> : `Recording · ${secondsLeft}s`}
            </div>
          )}
          {phase === 'done' && results && overall !== null && detail && mode === 'batting' && (() => {
            const far = detail.farPx !== undefined;
            const tooSmall = far ? (detail.farPx as number) < SMALL_PLAYER_PX : detail.playerSize < 0.36;
            const plan = retakePlan(results, mode, view, { playerSize: tooSmall ? 0 : 1, viewMismatch: false });
            const hide = hideOverallScore(detail.confidence, plan.withhold, far, results);
            return <LowerThird mark={hide ? null : overall} stills={phaseStills} />;
          })()}
        </div>
        {/* The skeleton on its own dark panel beside the clean picture, never on top of it */}
        <div className={`relative w-full overflow-hidden rounded-xl ${panelCap} ${showSkeleton ? '' : 'hidden'}`}
          style={{ aspectRatio: String(panelAspect), background: '#0A1024', border: '1px solid rgba(255,255,255,0.12)' }} data-skeleton-panel>
          <canvas ref={canvasRef} role="img" aria-label="Your body as a skeleton, beside the clip" className="pointer-events-none absolute inset-0 h-full w-full object-contain"
            style={{ transform: mirrored ? 'scaleX(-1)' : undefined }} />
        </div>
        </div>

        {fileShown && phase === 'done' && results && overall !== null && detail && reviewMoments.length > 0 && videoRef.current?.currentSrc && (() => {
          const far = detail.farPx !== undefined;
          const tooSmall = far ? (detail.farPx as number) < SMALL_PLAYER_PX : detail.playerSize < 0.36;
          const plan = retakePlan(results, mode, view, { playerSize: tooSmall ? 0 : 1, viewMismatch: false });
          // Same gate as the score card: a clip the analysis could not read well gets no review panel and no mark
          if (hideOverallScore(detail.confidence, plan.withhold, far, results)) return null;
          const fix = topFix(results);
          const weak = weakestMeasure(results);
          const dur = videoRef.current?.duration;
          const lastAt = reviewMoments[reviewMoments.length - 1]?.at ?? 0;
          return (
            <div className="mt-4" data-analysis-review>
              <AnalysisResultView
                title={`${mode === 'batting' ? 'Batting' : 'Bowling'} clip`} dateLabel="Just analysed" mark={overall}
                poster={phaseStills.find((s) => s.key === 'contact' || s.key === 'release')?.src ?? (phaseStills.length ? phaseStills[phaseStills.length - 1].src : null)}
                contactStill={phaseStills.find((s) => s.key === 'contact' || s.key === 'release')?.src ?? (phaseStills.length ? phaseStills[phaseStills.length - 1].src : null)}
                phaseStills={phaseStills}
                overlayStill={false}
                src={videoRef.current?.currentSrc ?? null}
                duration={dur && Number.isFinite(dur) ? dur : lastAt + 1}
                moments={reviewMoments} measuredKey="key"
                pose={withBatLandmarks(detail.pose, results)} poseSize={[detail.width, detail.height]} metrics={results}
                focus={{ heading: weak ? weak.label : 'Technical focus', cue: fix ? fix.fix : weak ? workOnPhrase(weak) : '' }}
                comparison={compare.state === 'ready' ? compare.data ?? null : null} trend={compare.state === 'ready' ? compare.trend ?? null : null}
                replayHref={null}
                drillsHref={weak ? `/academy/lessons/${lessonIdForMark(weak.key, mode)}` : null}
                mode={mode} hand={hand} view={view} shot={mode === 'batting' ? (shotType === 'auto' ? reading?.shot : shotType) : undefined}
              />
            </div>
          );
        })()}

        {fileShown && phase === 'done' && frameAt && frameAt.total > 1 && (
          <div className="mt-2 sm:mt-4 rounded-[10px] bg-[#252925] p-2 sm:p-3">
            <div className="flex items-center gap-2">
              <Button variant="secondary" className="min-h-[44px] min-w-[44px] shrink-0 !px-2 sm:!px-4" onClick={() => showFrame((frameAt.index ?? frameAt.key) - 1)}
                disabled={frameAt.index === 0} aria-label="Previous frame"><ChevronLeft aria-hidden size={20} className="inline sm:mr-1" /><span className="hidden sm:inline">Frame</span></Button>
              <input type="range" min={0} max={frameAt.total - 1} step={1} value={frameAt.index ?? frameAt.key}
                onChange={(event) => showFrame(Number(event.target.value))}
                className="h-2 min-w-0 flex-1 accent-[#C6FF1A]" aria-label="Move through the clip frame by frame" />
              <Button variant="secondary" className="min-h-[44px] min-w-[44px] shrink-0 !px-2 sm:!px-4" onClick={() => showFrame((frameAt.index ?? frameAt.key) + 1)}
                disabled={frameAt.index === frameAt.total - 1} aria-label="Next frame"><span className="hidden sm:inline">Frame</span><ChevronRight aria-hidden size={20} className="inline sm:ml-1" /></Button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-neutral-400">
              <span>{frameAt.index === null ? 'Playing' : `Frame ${frameAt.index + 1} of ${frameAt.total}${frameAt.index === frameAt.key ? ' · key position' : ''}`}</span>
              <span className="flex gap-4">
                {frameAt.index !== null && (
                  <button type="button" onClick={markHere} className="font-medium text-[#10251E] underline-offset-2 hover:underline">
                    {mode === 'bowling' ? 'Mark a ball here' : 'Mark a shot here'}
                  </button>
                )}
                <button type="button" onClick={() => showFrame(frameAt.key)} className="font-medium text-[#10251E] underline-offset-2 hover:underline">
                  Go to key position
                </button>
              </span>
            </div>
            {zoomBox && (
              <div role="radiogroup" aria-label="Clean clip framing" className="mt-3 inline-flex rounded-full border border-white/15 bg-[#101211] p-1">
                {([['full', 'Full frame'], ['zoom', 'Zoom on batter']] as const).map(([value, label]) => {
                  const active = (value === 'zoom') === zoomOn;
                  return (
                    <button key={value} type="button" role="radio" aria-checked={active} onClick={() => setZoomOn(value === 'zoom')}
                      className="min-h-[44px] rounded-full px-3 text-xs font-semibold transition-colors"
                      style={{ background: active ? '#C6FF1A' : 'transparent', color: active ? '#0A1024' : 'rgba(255,255,255,0.7)' }}>
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          {!cameraOn && (
            <>
              {!filmOpen ? (
                <>
                  <Button onClick={() => setFilmOpen(true)} disabled={busy}>Film</Button>
                  <Button variant="secondary" onClick={() => consent.run(() => fileInputRef.current?.click())} loading={phase === 'loading' && source === 'file'} disabled={busy}>
                    {phase === 'loading' && source === 'file' ? 'Reading your clip…' : 'Upload a clip'}
                  </Button>
                </>
              ) : (
                <div className="w-full">
                  <p className="mb-2 text-sm font-semibold text-white">How do you want to film?</p>
                  <div className="flex flex-wrap gap-3">
                    <Button onClick={() => consent.run(() => { setFilmOpen(false); setLiveNext(true); void startCamera(); })} disabled={busy}>Live session, {MAX_BALLS} balls</Button>
                    <Button variant="secondary" onClick={() => consent.run(() => { setFilmOpen(false); setLiveNext(false); void startCamera(); })} disabled={busy}>Ball by ball</Button>
                    <Button onClick={() => consent.run(() => { setFilmOpen(false); bulkInputRef.current?.click(); })} loading={phase === 'loading' && source === 'file'} disabled={busy}>
                      Bulk, up to {BULK_BALL_LIMIT} balls
                    </Button>
                    <Button variant="secondary" onClick={() => setFilmOpen(false)}>Back</Button>
                  </div>
                  <p className="mt-2 text-xs text-neutral-400">
                    Ball by ball: film one delivery or shot at a time with the live camera. Bulk: film the session in one video. Each ball is marked, up to {BULK_BALL_LIMIT}, from the first {BULK_READ_MS / 60000} minutes. A longer video says so, and the rest is not marked.
                  </p>
                </div>
              )}
              {fileShown && phase === 'done' && (
                <>
                  <Button variant="secondary" onClick={() => replay(1)} disabled={replaying}>Replay with skeleton</Button>
                  <Button variant="secondary" onClick={() => replay(0.25)} disabled={replaying}>Slow motion</Button>
                </>
              )}
              <input ref={fileInputRef} type="file" accept="video/*" className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void analyseFile(file);
                }} />
              <input ref={bulkInputRef} type="file" accept="video/*" capture="environment" className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void analyseFile(file, true);
                }} />
            </>
          )}
          {cameraOn && (
            <>
              <Button onClick={startRecording} disabled={phase === 'recording' || countdown !== null}>
                {countdown !== null ? countdown : liveNext ? (phase === 'done' ? 'Start again' : 'Start') : phase === 'done' ? 'Record again' : 'Record 5 seconds'}
              </Button>
              {phase === 'recording' && liveNext && source === 'camera' && (
                <Button onClick={finishRecording}>Done</Button>
              )}
              {phase === 'ready' && !sizing && (
                <button type="button" onClick={startSizeCheck} className="self-center text-sm font-medium text-[#10251E] underline-offset-2 hover:underline">
                  Stand in a T for 2 seconds
                </button>
              )}
              {sizing && (
                <button type="button" onClick={skipSizeCheck} className="self-center text-sm font-medium text-neutral-300 underline-offset-2 hover:underline">
                  Skip the T-pose
                </button>
              )}
              <Button variant="secondary" onClick={flipCamera} disabled={phase === 'recording' || countdown !== null}>
                {facing === 'environment' ? 'Use front camera' : 'Use back camera'}
              </Button>
              <Button variant="secondary" onClick={turnOff} disabled={phase === 'recording'}>Stop camera</Button>
            </>
          )}
          <button type="button" onClick={() => openGuide(null)} className="self-center text-sm font-medium text-[#10251E] underline-offset-2 hover:underline">
            How to film
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
      </Card>

      {shots && phase === 'done' && liveResult && (
        <Card title="Your session" data-aw="side">
          <FilmBalls
            selected={shotPick + 1}
            onPick={(n) => { const entry = shots[n - 1]; if (entry) pickShot(entry, n - 1); }}
            balls={shots.map((e, i) => ({
              number: i + 1, score: e.overall, shot: e.shot, startSec: e.win.start, endSec: e.win.end, contactSec: e.time,
              contact: e.analysis.metrics.find((m) => m.key === 'batSwingPlane')?.score ?? null,
              label: e.shot ? SHOT_TYPE_LABELS[e.shot] : '',
            }))}
          />
        </Card>
      )}

      {shots && phase === 'done' && !liveResult && (
          <Card data-aw="side" title={mode === 'bowling' ? 'Deliveries in this clip' : 'Shots in this clip'}
            description={`We found ${shots.length} ${mode === 'bowling' ? (shots.length === 1 ? 'delivery' : 'deliveries') : (shots.length === 1 ? 'shot' : 'shots')} and marked each one. Tap one to see it in full.`}>
            {pick && (
              <p className="mb-4 text-sm leading-relaxed text-neutral-300">
                Your best was {name(pick.best)}, at {shots[pick.best].overall}. {name(pick.toWorkOn).replace(/^./, (c) => c.toUpperCase())} has
                the most room to grow, so it is a good one to look at next.
              </p>
            )}
            <ul className="space-y-2">
              {shots.map((entry, i) => {
                const on = i === shotPick;
                return (
                  <li key={i}>
                    <div className="flex items-stretch gap-2">
                    <button type="button" aria-pressed={on}
                      onClick={() => pickShot(entry, i)}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${on ? 'border-[#C6FF1A]/60 bg-[#C6FF1A]/10' : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'}`}>
                      <span className="w-14 shrink-0 text-xs text-neutral-500">{clipTime(entry.time)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-white">
                          {mode === 'bowling' ? `Ball ${i + 1}` : `Shot ${i + 1}`}{entry.shot ? ` · ${SHOT_TYPE_LABELS[entry.shot]}` : ''}
                        </span>
                        {pick && i === pick.best && <span className="text-xs font-medium" style={{ color: GOLD }}>Best of the session</span>}
                        {pick && i === pick.toWorkOn && <span className="text-xs font-medium text-amber-400">One to work on</span>}
                      </span>
                      <span className="text-xl font-bold" style={{ color: scoreColour(entry.overall) }}>{entry.overall}</span>
                    </button>
                    {shots.length > 1 && (
                      <button type="button" onClick={() => removeShot(i)} aria-label={`Remove ${mode === 'bowling' ? 'ball' : 'shot'} ${i + 1}`}
                        className="rounded-lg border border-white/10 px-3 text-sm text-neutral-400 hover:bg-white/[0.05] hover:text-white"><X aria-hidden size={18} /></button>
                    )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-neutral-500">
              {mode === 'bowling'
                ? 'Deliveries are found from the bowling arm coming over. If one is missing, move the clip to its release with the frame buttons and tap "Mark a ball here". Use the cross to take out anything that was not a delivery.'
                : 'Shots are found from the movement of the hands, so a leave can be missed. If one is missing, move the clip to it with the frame buttons and tap "Mark a shot here". Use the cross to take out anything that was not a shot. To correct a shot\'s name, open it and pick the right shot type above.'}
            </p>
          </Card>
      )}

      {results && overall !== null && detail && (
        <Card
          data-aw="side" data-aw-results=""
          title={shots ? `${mode === 'bowling' ? 'Ball' : 'Shot'} ${shotPick + 1} of ${shots.length}` : `${mode === 'bowling' ? 'Bowling' : 'Batting'} analysis`}
        >
          {(() => {
            const viewMismatch = detail.warnings.some((warning) => /front-on|side-on|Turn the phone|Face the camera/i.test(warning));
            const tooSmall = detail.farPx !== undefined ? detail.farPx < SMALL_PLAYER_PX : detail.playerSize < 0.36;
            const plan = retakePlan(results, mode, view, { playerSize: tooSmall ? 0 : 1, viewMismatch });
            const onFarClip = detail.farPx !== undefined;
            const fewClear = onFarClip && !hasEnoughClear(results);
            const eyesFar = onFarClip && results.some((m) => m.key === 'headLevel' && m.clearReason === 'far');
            const eyesOnBallFar = onFarClip && results.some((m) => m.key === 'eyesOnBall' && (m.clearReason === 'far' || m.clearReason === 'hidden'));
            const batNotClear = onFarClip && results.some((m) => m.clearReason === 'bat');
            const shoulderHidden = onFarClip && results.some((m) => m.key === 'shoulderLevel' && m.clearReason === 'far');
            // The reason named is always one a measure actually reported, and so is the part named with it
            const failedMetric = results.find((m) => m.confidence === 'low' && m.clearReason && m.clearReason !== 'far' && m.clearReason !== 'bat');
            const clipReason = tooSmall ? 'small' as const : viewMismatch ? 'angle' as const
              : failedMetric?.clearReason
              ?? (detail.warnings.some((warning) => /feet|whole body/i.test(warning)) ? 'hidden' as const : null);
            const clipLine = (detail.confidence === 'low' || fewClear) && clipReason ? retakeLine(failedMetric?.key ?? 'clip', clipReason, view) : null;
            const retakeText = clipLine ?? plan.line;
            const hidden = hideOverallScore(detail.confidence, plan.withhold, onFarClip, results);
            const farNote = detail.farNotice ?? (detail.farPx !== undefined && detail.farPx < SMALL_PLAYER_PX ? SMALL_PLAYER_MESSAGE : null);
            const fix = topFix(results);
            const weak = weakestMeasure(results);
            const strong = strongestMeasure(results);
            return (
              <div className="rounded-xl px-4 py-4" style={{ background: 'rgba(11,11,11,0.88)' }}>
                <p className="text-4xl font-bold leading-none" style={{ color: hidden ? '#BEBEC4' : scoreColour(overall) }}>
                  {hidden ? 'Let’s film that again' : overall}
                </p>
                {!hidden && (
                  <p className="mt-3 text-sm leading-relaxed text-neutral-300">
                    <span className="text-[#BEBEC4]">What does this score mean? </span>{scoreMeaning(overall)}
                  </p>
                )}
                {retakeText && (
                  <div className="mt-4 rounded-lg border border-amber-900/80 bg-amber-950/40 px-3 py-3">
                    <p className="text-sm font-medium text-white">Retake recommended</p>
                    <p className="mt-1 text-sm leading-relaxed text-amber-100">{retakeText}</p>
                    <Button className="mt-3" onClick={() => void retake()}>Retake</Button>
                  </div>
                )}
                {hidden && !retakeText && (
                  <p className="mt-3 text-sm leading-relaxed text-amber-200">{LOW_CONFIDENCE_MESSAGE}</p>
                )}
                {!hidden && strong && (
                  <p className="mt-4 text-sm leading-relaxed text-white">
                    <span className="text-[#BEBEC4]">Strength. </span>{strengthPhrase(strong)}
                  </p>
                )}
                {!hidden && fix && (
                  <p className="mt-2 text-sm leading-relaxed text-white">
                    <span className="text-[#BEBEC4]">One fix. </span>{fix.fix}
                  </p>
                )}
                {!hidden && weak && (
                  <p className="mt-2 text-sm leading-relaxed text-white">
                    <Link href={`/academy/lessons/${lessonIdForMark(weak.key, mode)}`} className="font-medium text-[#10251E] underline-offset-2 hover:underline">
                      Academy drill for {weak.label}
                    </Link>
                  </p>
                )}
                {!hidden && !fix && weak && (
                  <p className="mt-2 text-sm leading-relaxed text-white">
                    <span className="text-[#BEBEC4]">{weak.score >= ON_TARGET ? 'Keep an eye on' : 'Work on'}. </span>{workOnPhrase(weak)}
                  </p>
                )}
                {!hidden && (() => {
                  const breakdown = scoreBreakdown(results);
                  if (breakdown.counted.length === 0) return null;
                  return (
                    <div className="mt-3" data-testid="score-breakdown">
                      <p className="text-sm font-medium text-white">{breakdown.line}</p>
                      <ul className="mt-2 grid gap-1">
                        {breakdown.counted.map((row) => {
                          const isFix = !!fix && weak?.key === row.key;
                          return (
                            <li key={row.key} className="flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-sm"
                              style={{ background: 'rgba(240,226,190,0.06)', border: isFix ? '1px solid rgba(198,255,26,0.5)' : '1px solid transparent' }}>
                              <span className="min-w-0 flex-1 truncate text-neutral-200">{row.label}</span>
                              {isFix && <span className="text-xs font-semibold text-[#10251E]">One fix</span>}
                              <span className="w-8 text-right font-semibold tabular-nums" style={{ color: scoreColour(row.score) }}>{row.score}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })()}
                {(() => {
                  const skipped = [eyesFar && 'eyes level at stance', eyesOnBallFar && 'eyes on the ball at contact', batNotClear && 'bat angle', shoulderHidden && 'shoulder alignment'].filter(Boolean) as string[];
                  const excludedChecks = scoreBreakdown(results).skipped;
                  if (skipped.length === 0 && excludedChecks.length === 0 && !farNote) return null;
                  const title = onFarClip ? 'Far clip' : 'About this clip';
                  const badge = excludedChecks.length > 0 ? `${excludedChecks.length} ${excludedChecks.length === 1 ? 'check' : 'checks'} skipped` : undefined;
                  return (
                    <div className="mt-4" data-testid="clip-notes">
                      <Disclosure variant="pill" title={title} badge={badge}>
                        {eyesFar && <p className="text-sm leading-relaxed text-neutral-300">Eyes level at stance was too far to read at this distance, so it is left out of the score.</p>}
                        {eyesOnBallFar && <p className="text-sm leading-relaxed text-neutral-300">Eyes on the ball at contact could not be read reliably on this clip, so it is left out of the score.</p>}
                        {batNotClear && <p className="text-sm leading-relaxed text-neutral-300">Bat not clear: the bat could not be seen well enough to measure its angle, so it is left out of the score.</p>}
                        {shoulderHidden && <p className="text-sm leading-relaxed text-neutral-300">Shoulder alignment is not shown on far clips yet, so it is left out of the score.</p>}
                        {excludedChecks.length > 0 && (
                          <ul className="grid gap-1" data-testid="skipped-checks">
                            {excludedChecks.map((c) => (
                              <li key={c.key} className="flex items-center justify-between gap-3 text-sm text-neutral-300">
                                <span className="min-w-0 flex-1 truncate">{c.label}</span>
                                <span className="text-xs font-semibold text-[#F0E2BE]">Skipped · not counted</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {farNote && (
                          <p className="text-sm leading-relaxed text-neutral-300">
                            {farNote.startsWith(`${RECOMMENDED_LABEL}:`)
                              ? <><span className="font-semibold text-[#10251E]">{RECOMMENDED_LABEL}</span>{farNote.slice(RECOMMENDED_LABEL.length)}</>
                              : farNote}
                          </p>
                        )}
                      </Disclosure>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          <div className="mt-4"><Disclosure title="More detail" hint="Confidence, causes and the longer read">
            <div>
          <p className="mb-3 text-sm text-neutral-400">{detail.confidence} confidence · player seen in {frameCount} frames</p>
          {detail.warnings.length > 0 && <p className="mb-3 text-sm text-amber-200">{detail.warnings.join(' · ')}</p>}
          {guideCardFor(detail.warnings) && (
            <button type="button" onClick={() => openGuide(guideCardFor(detail.warnings) ?? 'angle')} className="mb-4 text-sm font-medium text-[#10251E] underline-offset-2 hover:underline">
              How to film this
            </button>
          )}
          {(() => {
            const chains = coachingChains(results);
            if (chains.length === 0) {
              const weak = weakestMeasure(results);
              return weak ? (
                <p className="mb-4 text-sm leading-relaxed text-neutral-200">
                  <span className="font-semibold text-white">One drill. </span>{drillFor(weak)}
                </p>
              ) : null;
            }
            return (
              <ul className="mb-4 space-y-3">
                {chains.map((chain) => (
                  <li key={chain.key} className="rounded-lg border border-white/10 px-3 py-2 text-sm leading-relaxed text-neutral-200">
                    <p><span className="font-medium text-white">Problem. </span>{chain.problem}</p>
                    <p className="mt-1"><span className="font-medium text-white">Likely cause. </span>{chain.likelyCause}</p>
                    <p className="mt-1"><span className="font-medium text-white">Fix. </span>{chain.fix}</p>
                  </li>
                ))}
              </ul>
            );
          })()}
          {coaching.state !== 'idle' && (
            <div className="mb-4 rounded-lg border px-4 py-3" style={{ borderColor: 'rgba(198,255,26,0.3)', background: 'rgba(198,255,26,0.06)' }}>
              <p className="text-xs font-medium uppercase tracking-wide" style={{ color: GOLD }}>Coach AI</p>
              {coaching.state === 'loading' ? (
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-200">Writing your read…</p>
              ) : coaching.summary ? (
                <dl className="mt-2 space-y-2 text-sm leading-snug text-neutral-100">
                  <div><dt className="text-xs uppercase tracking-wide text-neutral-400">Went well</dt><dd>{coaching.summary.wentWell}</dd></div>
                  <div><dt className="text-xs uppercase tracking-wide text-neutral-400">One fix</dt><dd className="font-medium text-white">{coaching.summary.oneFix}</dd></div>
                  <div><dt className="text-xs uppercase tracking-wide text-neutral-400">Next drill</dt><dd>{coaching.summary.nextDrill}</dd></div>
                  {coaching.summary.progress && <div><dt className="text-xs uppercase tracking-wide text-neutral-400">Progress</dt><dd>{coaching.summary.progress}</dd></div>}
                </dl>
              ) : (
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-neutral-200">{coaching.text}</p>
              )}
            </div>
          )}

          {mode === 'batting' && reading && (
            <p className="mb-4 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-neutral-300">
              We read this as a <strong className="text-white">{SHOT_TYPE_LABELS[reading.shot]}</strong>
              {reading.confident ? '.' : ', though it was a close call.'} If that is not the shot you played, pick the right one above and it will be marked again.
            </p>
          )}
          {detail && detail.farPx === undefined && detail.playerSize < 0.3 && (
            <p className="mb-4 rounded-lg border border-amber-900 bg-amber-950/40 px-3 py-2 text-sm text-amber-200">
              The player is small in this video (about {Math.round(detail.playerSize * 100)}% of the picture height), so these
              numbers are less reliable. Film closer, with the player filling at least a third of the height.
            </p>
          )}

          {detail && detail.unique.length > 0 && (
            <div className="mb-5 rounded-lg border px-4 py-3" style={{ borderColor: 'rgba(198,255,26,0.45)', background: 'rgba(198,255,26,0.08)' }}>
              <p className="text-xs font-medium uppercase tracking-wide" style={{ color: '#E4FF8F' }}>Unique action noticed</p>
              {detail.unique.map((key) => (
                <div key={key} className="mt-2">
                  <p className="text-sm font-medium text-white">{UNIQUE_ACTIONS[key].title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-neutral-300">{UNIQUE_ACTIONS[key].detail}</p>
                </div>
              ))}
              <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                The rest of the scores still compare against the textbook. A unique action should be judged on what it produces,
                so have a coach look at it as its own action before changing anything.
              </p>
            </div>
          )}

          {detail && (() => {
            const shownShot: ShotType = shotType === 'auto' ? (reading?.shot ?? 'drive') : shotType;
            const reference = getReference(mode, mode === 'batting' ? shownShot : undefined, view);
            const otherView: View = view === 'side' ? 'front' : 'side';
            return (
              <div className="mb-6">
                <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide" style={{ color: GOLD }}>
                      {reference.title} · {reference.moment}
                    </p>
                    <ul className="mt-1 list-disc space-y-1.5 pl-5 text-sm text-neutral-300">
                      {results.filter((m) => !m.excused).map((m) => (
                        <li key={m.key}>{m.label}: target {formatRange(m)}</li>
                      ))}
                    </ul>
                    <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                      No cleared photograph of the textbook position is available. These ranges are the same coaching targets the measurements use.
                    </p>
                </div>
                <p className="mt-2 text-xs text-neutral-500">
                  On the contact frame, gold is on target, amber is close, red needs work. The textbook ranges are for a {hand === 'right' ? 'right' : 'left'}-handed player seen {view === 'side' ? 'side-on' : 'front-on'}, so the clip may face the other way.
                </p>

                <div className="mt-4 rounded-lg border border-neutral-800 bg-neutral-950/60 px-4 py-3">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-500">
                    The same position from {otherView === 'side' ? 'side-on' : 'front-on'}
                  </p>
                  <p className="text-sm leading-relaxed text-neutral-300">
                    Film a {otherView === 'side' ? 'side-on' : 'front-on'} clip to have this side of your technique measured too.
                  </p>
                </div>

                <details className="mt-4 rounded-lg border border-neutral-800 bg-neutral-950/60 px-4 py-3">
                  <summary className="cursor-pointer text-sm font-medium text-white">What the textbook says</summary>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-neutral-300">
                    {reference.checkpoints.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                  {reference.sources.length > 0 && (
                    <p className="mt-3 text-xs text-neutral-500">
                      Based on:{' '}
                      {reference.sources.map((sourceItem, i) => (
                        <span key={sourceItem.url}>
                          {i > 0 && '; '}
                          <a href={sourceItem.url} target="_blank" rel="noreferrer" className="underline hover:text-neutral-300">{sourceItem.label}</a>
                        </span>
                      ))}
                      , and standard coaching practice.
                    </p>
                  )}
                  {reference.sources.length === 0 && (
                    <p className="mt-3 text-xs text-neutral-500">Based on standard coaching practice.</p>
                  )}
                </details>
              </div>
            );
          })()}

          {clipPreSlowed && <p className="mb-4 text-sm leading-relaxed text-neutral-300">{PRE_SLOWED_NOTE}</p>}
          <ul className="space-y-5">
            {results.map((m) => {
              const offerOptionalRetake = m.confidence === 'low' && retakePlan(results, mode, view).keyFails.length === 0;
              return (
              <li key={m.key}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium text-white">
                    {m.label}
                    {m.excused && m.confidence !== 'low' && (
                      <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: 'rgba(198,255,26,0.15)', color: '#E4FF8F' }}>
                        unique action · not counted
                      </span>
                    )}
                  </span>
                  <span className="text-right text-neutral-400">
                    {m.confidence === 'low'
                      ? CLEAR_IMAGE
                      : <>{formatValue(m)} · <span className="font-semibold" style={{ color: m.excused ? '#E4FF8F' : scoreColour(m.score) }}>{m.score}/100</span>
                        <span className="text-neutral-500"> · {m.confidence ?? detail?.confidence ?? 'medium'}</span></>}
                  </span>
                </div>
                {offerOptionalRetake && (
                  <button type="button" onClick={() => void retake()} className="mt-1 text-xs font-medium text-[#10251E] underline-offset-2 hover:underline">
                    Retake if you like
                  </button>
                )}
                {m.confidence !== 'low' && (
                  <>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-800">
                  <div className="h-full rounded-full" style={{ width: `${m.score}%`, background: m.excused ? '#C6FF1A' : scoreColour(m.score) }} />
                </div>
                <p className="mt-1.5 text-xs text-neutral-400">
                  Target {formatRange(m)}
                  {m.best !== undefined && m.best >= m.ideal[0] && m.best <= m.ideal[1] ? `, best at ${m.best}${m.unit}` : ''}.{' '}
                  {m.score >= 97 ? 'Textbook.' : m.score >= ON_TARGET ? `Inside the range. ${m.tip}` : m.tip}
                </p>
                  </>
                )}
                {batBlurNote(clipFps, m) && (
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">{batBlurNote(clipFps, m)}</p>
                )}
              </li>
            );
            })}
          </ul>

          {mode === 'bowling' && detail?.elbow && (() => {
            const { extension, frames: seen, mostBent, atRelease, hyperextension, kind } = detail.elbow;
            const over = extension !== null && extension > ELBOW_EXTENSION_LIMIT;
            return (
              <div className="mt-6 rounded-lg border px-4 py-3"
                style={{ borderColor: over ? 'rgba(245,158,11,0.45)' : 'rgba(255,255,255,0.1)', background: over ? 'rgba(245,158,11,0.07)' : 'rgba(255,255,255,0.02)' }}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-medium text-white">Bowling arm reference check</p>
                  <p className="whitespace-nowrap text-sm font-semibold" style={{ color: extension === null ? 'rgba(255,255,255,0.5)' : over ? '#f59e0b' : GOLD }}>
                    {extension === null ? 'No reading' : `Extension ${Math.round(extension)}° of ${ELBOW_EXTENSION_LIMIT}°`}
                  </p>
                </div>
                {kind && (
                  <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                    <dt className="text-neutral-400">Movement seen</dt>
                    <dd className="font-semibold text-white">{ELBOW_KIND_LABELS[kind]}</dd>
                    <dt className="text-neutral-400">Extension</dt>
                    <dd className="text-neutral-200">{Math.round(extension ?? 0)}° <span className="text-neutral-500">(counted, reference {ELBOW_EXTENSION_LIMIT}°)</span></dd>
                    <dt className="text-neutral-400">Hyperextension</dt>
                    <dd className="text-neutral-200">{Math.round(hyperextension ?? 0)}° <span className="text-neutral-500">(past straight, not counted)</span></dd>
                  </dl>
                )}
                {extension !== null && (
                  <div className="relative mt-3 h-2 rounded-full bg-neutral-800">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, (extension / 30) * 100)}%`, background: over ? '#f59e0b' : GOLD }} />
                    {/* The 15 degree reference line */}
                    <div className="absolute -top-1 h-4 w-0.5 bg-white/70" style={{ left: '50%' }} aria-hidden />
                  </div>
                )}
                <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                  {extension === null
                    ? 'The arm could not be read reliably from horizontal to release in this clip, so no figure is given. Film side-on in slow motion (120 or 240 frames a second) so that part of the action covers more frames.'
                    : over
                      ? `The elbow appeared to straighten by about ${Math.round(extension)}° between the arm reaching horizontal and release (from ${Math.round(mostBent ?? 0)}° to ${Math.round(atRelease ?? 0)}°). That is above the ${ELBOW_EXTENSION_LIMIT}° reference in the Laws, so further testing is recommended: film it again side-on and from behind in slow motion, and have a qualified coach look at it.`
                      : `The elbow appeared to straighten by about ${Math.round(extension)}° between the arm reaching horizontal and release, inside the ${ELBOW_EXTENSION_LIMIT}° reference in the Laws.`}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
                  Extension is counted only when the elbow bends after the arm passes horizontal and then straightens before release.
                  An arm that stays straight all the way up reads zero.
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                  Reference only, from {seen} frame{seen === 1 ? '' : 's'} of one camera. It is not a ruling on whether an action is legal
                  and it does not count towards the score. Only a multi-camera laboratory assessment can decide that.
                </p>
              </div>
            );
          })()}

          {compare.state === 'error' && <p role="alert" className="mt-3 text-sm text-[#101211]">Could not load earlier clips to compare with. Your analysis is still here.</p>}
          {compare.state === 'ready' && <ComparisonPanel comparison={compare.data ?? null} trend={compare.trend ?? null} />}
            </div>
          </Disclosure></div>

          <p className="mt-5 text-xs text-neutral-600">
            Scores are estimates from a single camera angle. 100 is only given for the textbook position itself; anything inside the
            target range scores 85 or more. Use them as a guide, not a verdict.
          </p>
        </Card>
      )}
      </>}
    </div>
  );
}
