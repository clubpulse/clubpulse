import { NextRequest, NextResponse } from 'next/server';
import { loadSessionProgressReport } from '@/lib/reports/load';
import { reportAuth, reportReply } from '@/lib/reports/http';

export async function GET(req: NextRequest) {
  const auth = await reportAuth(req);
  if ('error' in auth) return auth.error;
  const session = req.nextUrl.searchParams.get('session') ?? '';
  const child = req.nextUrl.searchParams.get('child');
  const loaded = await loadSessionProgressReport({ viewerId: auth.user.id, supabase: auth.supabase, sessionParam: session, childId: child });
  if (req.nextUrl.searchParams.get('format') === 'json') {
    if (!loaded.access.ok) return NextResponse.json({ error: loaded.access.error }, { status: loaded.access.status });
    return NextResponse.json({ progress: loaded.progress ?? null });
  }
  return reportReply(loaded.access, loaded.doc);
}
