// Where the RTM model files the Analyse page loads in the browser come from at run time. They are never committed to git.
//   1. RTM_MODEL_BASE_URL (an https CDN folder), when set: <base>/<name>/end2end.onnx
//   2. otherwise the private `rtm-models` Supabase bucket, as a short signed link (see migration 20261216000011, upload by hand once)
// The names are a fixed list, so nothing else in the bucket can be asked for.
import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

export const RTM_MODEL_NAMES = ['rtmpose-m', 'rtmdet-person'] as const;
export type RtmModelName = (typeof RTM_MODEL_NAMES)[number];
export const RTM_MODEL_BUCKET = 'rtm-models';
export const RTM_MODEL_LINK_SECONDS = 60 * 60;
const fileFor = (name: RtmModelName) => `${name}/end2end.onnx`;

export const isRtmModelName = (v: string): v is RtmModelName => (RTM_MODEL_NAMES as readonly string[]).includes(v);

export async function rtmModelLink(
  name: RtmModelName,
  env: Record<string, string | undefined> = process.env as Record<string, string | undefined>,
  sign: (path: string) => Promise<string | null> = async (path) => {
    const r = await createAdminClient().storage.from(RTM_MODEL_BUCKET).createSignedUrl(path, RTM_MODEL_LINK_SECONDS);
    return r.error ? null : (r.data?.signedUrl ?? null);
  },
): Promise<string | null> {
  const base = env.RTM_MODEL_BASE_URL?.trim().replace(/\/+$/, '');
  if (base) return base.startsWith('https://') ? `${base}/${fileFor(name)}` : null;
  return sign(fileFor(name));
}
