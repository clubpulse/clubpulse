import { NextRequest } from 'next/server';
import { loadAnalysisReport } from '@/lib/reports/load';
import { reportAuth, reportReply } from '@/lib/reports/http';

export async function GET(req: NextRequest) {
  const auth = await reportAuth(req);
  if ('error' in auth) return auth.error;
  const session = req.nextUrl.searchParams.get('session') ?? '';
  const ball = req.nextUrl.searchParams.get('ball');
  const loaded = await loadAnalysisReport({ viewerId: auth.user.id, supabase: auth.supabase, sessionParam: session, ballId: ball });
  return reportReply(loaded.access, loaded.doc);
}
