// Pure helpers for the research mesh files: decoding int16 frames to metres, projecting with the per-frame camera matrices.
export type Manifest = {
  frames: number; fps: number; vertexCount: number; faceCount: number;
  verts: { scale: number; offset: [number, number, number] };
  video: { width: number; height: number };
  projection: { P: number[][] | number[] };
  releaseFrame: number; releaseTime: number;
  keyFrames: { deliveryStride: number; release: number; followThrough: number };
  metrics: { knee: number; fwd: number; side: number }[];
  metricsDef?: Record<string, string>;
  label?: string; licence?: string; credit?: string; overlayNote?: string;
  eventType?: string; eventLabel?: string; clipId?: string;
};

export type ModelData = { verts: Int16Array; faces: Uint16Array };

/** Writes frame `f` of the int16 vertex block into `out` as metres (length vertexCount * 3). */
export function decodeFrame(data: ModelData, m: Manifest, f: number, out: Float32Array): Float32Array {
  const n = m.vertexCount * 3;
  const base = f * n;
  const { scale, offset } = m.verts;
  for (let i = 0; i < n; i += 3) {
    out[i] = data.verts[base + i] * scale + offset[0];
    out[i + 1] = data.verts[base + i + 1] * scale + offset[1];
    out[i + 2] = data.verts[base + i + 2] * scale + offset[2];
  }
  return out;
}

/** The 3x4 row-major matrix for a frame, whether the file stores 96 rows of 12 numbers or 96 nested 3x4 arrays. */
export function projectionFor(m: Manifest, f: number): number[] {
  const P = m.projection.P as (number[] | number[][])[] | number[];
  const row = (P as unknown[])[Math.min(f, m.frames - 1)];
  if (Array.isArray(row)) return (row as unknown[]).flat() as number[];
  const flat = P as number[];
  return flat.slice(f * 12, f * 12 + 12);
}

/** Projects every vertex: u, v in the video's own pixels (manifest.video width by height), w for depth. */
export function projectFrame(xyz: Float32Array, P: number[], u: Float32Array, v: Float32Array, w: Float32Array): void {
  const count = xyz.length / 3;
  for (let i = 0; i < count; i++) {
    const x = xyz[i * 3], y = xyz[i * 3 + 1], z = xyz[i * 3 + 2];
    const a = P[0] * x + P[1] * y + P[2] * z + P[3];
    const b = P[4] * x + P[5] * y + P[6] * z + P[7];
    const c = P[8] * x + P[9] * y + P[10] * z + P[11];
    w[i] = c;
    u[i] = a / c;
    v[i] = b / c;
  }
}

/** Triangle indices ordered back to front by mean depth. Pass sort=false when depth is flat (the orthographic model). */
export function drawOrder(faces: Uint16Array, w: Float32Array, sort: boolean): Uint32Array {
  const count = faces.length / 3;
  const order = new Uint32Array(count);
  for (let i = 0; i < count; i++) order[i] = i;
  if (!sort) return order;
  const depth = new Float32Array(count);
  for (let i = 0; i < count; i++) depth[i] = (w[faces[i * 3]] + w[faces[i * 3 + 1]] + w[faces[i * 3 + 2]]) / 3;
  return order.sort((a, b) => depth[b] - depth[a]);
}

export function keyFrameList(m: Manifest): { frame: number; label: string }[] {
  const out = new Map<number, string>();
  for (let f = 0; f < m.frames; f += m.keyFrames.deliveryStride) out.set(f, `${f}`);
  out.set(m.keyFrames.release, m.eventLabel ?? 'Release');
  out.set(m.keyFrames.followThrough, 'Follow-through');
  return [...out.entries()].sort((a, b) => a[0] - b[0]).map(([frame, label]) => ({ frame, label }));
}

export const clampFrame = (f: number, frames: number) => Math.max(0, Math.min(frames - 1, Math.round(f)));
