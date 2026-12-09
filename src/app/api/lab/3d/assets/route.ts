import { getCurrentUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { researchLabAllowed } from '@/lib/research-lab/access';
import { ALL_PATHS, RESEARCH_BUCKET, SIGNED_URL_SECONDS, type AssetUrls } from '@/lib/research-lab/assets';

export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };
const notFound = () => new Response('Not found', { status: 404, headers: HEADERS });

export async function GET(): Promise<Response> {
  const user = await getCurrentUser();
  if (!researchLabAllowed(process.env, user)) return notFound();

  const { data, error } = await createAdminClient().storage.from(RESEARCH_BUCKET).createSignedUrls(ALL_PATHS, SIGNED_URL_SECONDS);
  if (error || !data || data.length !== ALL_PATHS.length) {
    return Response.json({ error: 'Could not prepare the research files' }, { status: 502, headers: HEADERS });
  }
  const u: Record<string, string> = {};
  for (const row of data) {
    if (!row.signedUrl || row.error) return Response.json({ error: 'Could not prepare the research files' }, { status: 502, headers: HEADERS });
    u[row.path ?? ''] = row.signedUrl;
  }
  const at = (p: string) => u[p] ?? '';
  const urls: AssetUrls = {
    index: at(ALL_PATHS[0]), clip: at(ALL_PATHS[1]),
    gvhmr: { manifest: at(ALL_PATHS[2]), verts: at(ALL_PATHS[3]), faces: at(ALL_PATHS[4]) },
    anny: { manifest: at(ALL_PATHS[5]), verts: at(ALL_PATHS[6]), faces: at(ALL_PATHS[7]) },
  };
  if (Object.values(urls).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v))).some((s) => !s)) {
    return Response.json({ error: 'Could not prepare the research files' }, { status: 502, headers: HEADERS });
  }
  return Response.json({ expiresIn: SIGNED_URL_SECONDS, urls }, { headers: HEADERS });
}
