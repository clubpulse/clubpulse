import { NextRequest } from 'next/server';
import { loadProgressReport } from '@/lib/reports/load';
import { reportAuth, reportReply } from '@/lib/reports/http';

export async function GET(req: NextRequest) {
  const auth = await reportAuth(req);
  if ('error' in auth) return auth.error;
  const player = req.nextUrl.searchParams.get('player');
  const loaded = await loadProgressReport({ viewerId: auth.user.id, playerId: player });
  return reportReply(loaded.access, loaded.doc);
}
