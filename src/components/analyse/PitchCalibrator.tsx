'use client';

/**
 * PitchCalibrator
 * ---------------
 * Shows one frame of the clip and asks the player to tap two points a known distance apart
 * (stump to stump by default). That gives the scale speed is measured with. Taps are kept in
 * video pixels, whatever size the picture is shown at, and nothing leaves the device.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { scaleFromPoints, type PixelPoint, type Scale } from '@/lib/analysis/ball-speed';
import { PITCH_LENGTH_M } from '@/lib/analysis/ball-track';

const GOLD = '#EFC84A';
const SHOW_WIDTH = 960;
/** Popping crease to popping crease */
const CREASE_TO_CREASE_M = 17.68;

type Props = {
  file: File;
  /** `recordedFps` is set only for a slow-motion clip the file does not describe */
  onConfirm: (scale: Scale, recordedFps: number | null) => void;
  /** Carry on without a speed */
  onSkip: () => void;
  onCancel: () => void;
};

function seeked(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    if (Math.abs(video.currentTime - time) < 1e-3) return resolve();
    video.addEventListener('seeked', () => resolve(), { once: true });
    video.currentTime = time;
  });
}

export function PitchCalibrator({ file, onConfirm, onSkip, onCancel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLCanvasElement | null>(null);
  const [video, setVideo] = useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [points, setPoints] = useState<PixelPoint[]>([]);
  const [metres, setMetres] = useState(String(PITCH_LENGTH_M));
  const [recorded, setRecorded] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  // Grab one frame to tap on
  useEffect(() => {
    let cancelled = false;
    const url = URL.createObjectURL(file);
    const el = document.createElement('video');
    el.muted = true;
    el.playsInline = true;
    el.preload = 'auto';
    (async () => {
      try {
        el.src = url;
        await new Promise<void>((resolve, reject) => {
          el.addEventListener('loadeddata', () => resolve(), { once: true });
          el.addEventListener('error', () => reject(new Error('unreadable')), { once: true });
        });
        // iPhones only hand over frames once the video has started at least once
        await el.play().catch(() => undefined);
        el.pause();
        const w = el.videoWidth;
        const h = el.videoHeight;
        if (!w || !h) throw new Error('unreadable');
        const duration = Number.isFinite(el.duration) ? el.duration : 1;
        await seeked(el, Math.min(0.3, Math.max(0, duration / 4)));
        const scale = Math.min(1, SHOW_WIDTH / w);
        const frame = document.createElement('canvas');
        frame.width = Math.round(w * scale);
        frame.height = Math.round(h * scale);
        frame.getContext('2d')?.drawImage(el, 0, 0, frame.width, frame.height);
        if (cancelled) return;
        frameRef.current = frame;
        setVideo({ w, h });
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        el.removeAttribute('src');
        el.load();
        URL.revokeObjectURL(url);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file]);

  // Draw the frame with the taps on top
  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame || !video) return;
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(frame, 0, 0);
    const toCanvas = (p: PixelPoint) => ({ x: (p.x / video.w) * canvas.width, y: (p.y / video.h) * canvas.height });
    const unit = Math.max(2, canvas.width / 320);
    ctx.lineWidth = unit;
    ctx.strokeStyle = GOLD;
    ctx.fillStyle = GOLD;
    if (points.length === 2) {
      const [a, b] = points.map(toCanvas);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const p of points.map(toCanvas)) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, unit * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [points, video]);

  const tap = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (!video) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const point = {
        x: ((event.clientX - rect.left) / rect.width) * video.w,
        y: ((event.clientY - rect.top) / rect.height) * video.h,
      };
      setMessage(null);
      // A third tap starts again
      setPoints((current) => (current.length >= 2 ? [point] : [...current, point]));
    },
    [video],
  );

  const confirm = () => {
    if (points.length < 2) {
      setMessage('Tap two points first.');
      return;
    }
    const scale = scaleFromPoints(points[0], points[1], Number(metres));
    if (!scale) {
      setMessage('Tap two points further apart, and enter a distance above zero.');
      return;
    }
    onConfirm(scale, recorded ? Number(recorded) : null);
  };

  const preset = (value: number, label: string) => (
    <button
      key={label}
      type="button"
      onClick={() => setMetres(String(value))}
      style={{
        padding: '6px 10px',
        borderRadius: '8px',
        border: '1px solid rgba(255,255,255,0.12)',
        background: Number(metres) === value ? 'rgba(255,255,255,0.14)' : 'transparent',
        color: Number(metres) === value ? '#fff' : 'rgba(240,236,228,0.6)',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
      }}
    >
      {label} · {value} m
    </button>
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: '14px',
        padding: '18px',
      }}
    >
      <div>
        <h3 style={{ fontSize: '13px', fontWeight: 700, color: GOLD, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '6px' }}>
          Mark the pitch for speed
        </h3>
        <p style={{ fontSize: '13px', color: 'rgba(240,236,228,0.6)', lineHeight: 1.6, margin: 0 }}>
          Tap the base of the stumps at each end, along the path the ball takes. Speed is measured against this distance,
          so a careful tap matters more than anything else on this screen.
        </p>
      </div>

      {failed && (
        <p style={{ fontSize: '13px', color: '#fca5a5', margin: 0 }}>
          This video can&apos;t be shown here. You can still analyse it, but there will be no speed.
        </p>
      )}

      {!failed && !video && <p style={{ fontSize: '13px', color: 'rgba(240,236,228,0.5)', margin: 0 }}>Loading a frame…</p>}

      {!failed && video && (
        <canvas
          ref={canvasRef}
          onPointerDown={tap}
          aria-label="Frame from your clip. Tap the two ends of the distance."
          style={{ width: '100%', height: 'auto', borderRadius: '10px', touchAction: 'manipulation', cursor: 'crosshair', background: '#000' }}
        />
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        {preset(PITCH_LENGTH_M, 'Stump to stump')}
        {preset(CREASE_TO_CREASE_M, 'Crease to crease')}
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'rgba(240,236,228,0.6)' }}>
          Distance (m)
          <input
            type="number"
            inputMode="decimal"
            min="0.1"
            step="0.01"
            value={metres}
            onChange={(e) => setMetres(e.target.value)}
            style={{ width: '84px', padding: '6px 8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: '#f0ece4', fontSize: '13px' }}
          />
        </label>
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12px', color: 'rgba(240,236,228,0.6)' }}>
        Slow-motion clip? Recorded at
        <select
          value={recorded}
          onChange={(e) => setRecorded(e.target.value)}
          style={{ padding: '6px 8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: '#f0ece4', fontSize: '13px' }}
        >
          <option value="">Not slow-motion (or let it detect)</option>
          <option value="60">60 fps</option>
          <option value="120">120 fps</option>
          <option value="240">240 fps</option>
        </select>
        <span style={{ flexBasis: '100%', lineHeight: 1.5 }}>
          The frame rate is read from the file. Only set this if the clip plays back slowly and the speed comes out far too low.
        </span>
      </label>

      {message && (
        <p role="alert" style={{ fontSize: '12px', color: '#fca5a5', margin: 0 }}>
          {message}
        </p>
      )}

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <Button onClick={confirm} disabled={failed || !video}>
          Analyse with speed
        </Button>
        <Button variant="secondary" onClick={() => setPoints([])} disabled={points.length === 0}>
          Clear taps
        </Button>
        <Button variant="secondary" onClick={onSkip}>
          Skip speed
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Choose another clip
        </Button>
      </div>
    </div>
  );
}
