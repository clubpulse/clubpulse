import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { researchLabAllowed } from '@/lib/research-lab/access';
import { loadCatalog } from '@/lib/research-lab/catalog';
import { DEFAULT_CLIP_ID, RESEARCH_BUCKET, SIGNED_URL_SECONDS, isValidClipId, modelPaths, pathsFor, type AssetUrls, type ModelId } from '@/lib/research-lab/assets';

export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };
const notFound = () => new Response('Not found', { status: 404, headers: HEADERS });
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: HEADERS });

export async function GET(req: NextRequest): Promise<Response> {
  const user = await getCurrentUser();
  if (!researchLabAllowed(process.env, user)) return notFound();

  const clipId = req.nextUrl.searchParams.get('clip') ?? DEFAULT_CLIP_ID;
  if (!isValidClipId(clipId)) return fail(400, 'Bad clip id');

  const catalog = await loadCatalog();
  if (!catalog) return fail(502, 'Could not load the clip list');
  const clip = catalog.clips.find((c) => c.id === clipId);
  if (!clip) return notFound();

  // Only the models the catalog lists: a model file that exists but is flagged in modelNotes is never signed.
  const paths = pathsFor(clip.id, clip.models);
  const { data, error } = await createAdminClient().storage.from(RESEARCH_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (error || !data || data.length !== paths.length) return fail(502, 'Could not prepare the research files');
  const u = new Map<string, string>();
  for (const row of data) {
    if (!row.signedUrl || row.error || !row.path) return fail(502, 'Could not prepare the research files');
    u.set(row.path, row.signedUrl);
  }
  const at = (p: string) => u.get(p) ?? '';
  const urls: AssetUrls = { index: at(paths[0]), clip: at(paths[1]) };
  for (const m of clip.models as ModelId[]) {
    const [manifest, verts, faces] = modelPaths(clip.id, m);
    urls[m] = { manifest: at(manifest), verts: at(verts), faces: at(faces) };
  }
  const all = [urls.index, urls.clip, ...clip.models.flatMap((m) => Object.values(urls[m] ?? {}))];
  if (all.some((s) => !s)) return fail(502, 'Could not prepare the research files');
  return Response.json({ expiresIn: SIGNED_URL_SECONDS, clipId: clip.id, models: clip.models, urls }, { headers: HEADERS });
}
