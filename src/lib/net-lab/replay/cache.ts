// The per-ball cache of what was read from a clip. Reading takes a few seconds, so it is done once per ball and kept on the device.
// The store is passed in (IndexedDB in the browser, a Map in tests), so the keying and the version check are testable.
import { REPLAY_VERSION, type ReplayAnalysis } from './types';

export interface KV { get(key: string): Promise<unknown>; set(key: string, value: unknown): Promise<void>; delete(key: string): Promise<void> }

export const cacheKey = (ballId: string): string => `netlab-replay:${ballId}`;

function valid(v: unknown): v is ReplayAnalysis {
  if (!v || typeof v !== 'object') return false;
  const a = v as Partial<ReplayAnalysis>;
  return a.version === REPLAY_VERSION && typeof a.fps === 'number' && typeof a.duration === 'number' && Array.isArray(a.ball) && Array.isArray(a.pose) && !!a.events;
}

/** A cached reading for this ball, or null. An older version, a damaged entry or a store that fails all read as "not cached". */
export async function readCached(kv: KV, ballId: string): Promise<ReplayAnalysis | null> {
  try {
    const v = await kv.get(cacheKey(ballId));
    if (valid(v)) return v;
    if (v != null) await kv.delete(cacheKey(ballId)).catch(() => undefined);
    return null;
  } catch { return null; }
}

export async function writeCached(kv: KV, ballId: string, a: ReplayAnalysis): Promise<void> {
  try { await kv.set(cacheKey(ballId), a); } catch { /* a full or blocked store only means it is read again next time */ }
}

export function memoryKV(): KV {
  const m = new Map<string, unknown>();
  return { get: async (k) => m.get(k), set: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); } };
}

/** IndexedDB when there is one, else memory. Never throws. */
export function browserKV(): KV {
  const fallback = memoryKV();
  if (typeof indexedDB === 'undefined') return fallback;
  const open = (): Promise<IDBDatabase> => new Promise((res, rej) => {
    const rq = indexedDB.open('shiftup-netlab', 1);
    rq.onupgradeneeded = () => { rq.result.createObjectStore('replay'); };
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
  const run = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const db = await open();
    return new Promise<T>((res, rej) => { const rq = f(db.transaction('replay', mode).objectStore('replay')); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
  };
  return {
    get: (k) => run('readonly', (s) => s.get(k)).catch(() => fallback.get(k)),
    set: (k, v) => run('readwrite', (s) => s.put(v, k)).then(() => undefined).catch(() => fallback.set(k, v)),
    delete: (k) => run('readwrite', (s) => s.delete(k)).then(() => undefined).catch(() => fallback.delete(k)),
  };
}
