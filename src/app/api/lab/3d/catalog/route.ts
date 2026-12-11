import { getCurrentUser } from '@/lib/auth/server';
import { researchLabAllowed } from '@/lib/research-lab/access';
import { loadCatalog } from '@/lib/research-lab/catalog';

export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };

export async function GET(): Promise<Response> {
  const user = await getCurrentUser();
  if (!researchLabAllowed(process.env, user)) return new Response('Not found', { status: 404, headers: HEADERS });
  const catalog = await loadCatalog();
  if (!catalog) return Response.json({ error: 'Could not load the clip list' }, { status: 502, headers: HEADERS });
  return Response.json(catalog, { headers: HEADERS });
}
