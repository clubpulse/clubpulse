import { NextRequest } from 'next/server';
import { loadNetLabReport } from '@/lib/reports/load';
import { reportAuth, reportReply } from '@/lib/reports/http';

export async function GET(req: NextRequest) {
  const auth = await reportAuth(req);
  if ('error' in auth) return auth.error;
  const session = req.nextUrl.searchParams.get('session') ?? '';
  const loaded = await loadNetLabReport({ viewerId: auth.user.id, supabase: auth.supabase, sessionId: session });
  return reportReply(loaded.access, loaded.doc);
}
