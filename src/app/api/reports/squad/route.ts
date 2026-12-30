import { NextRequest } from 'next/server';
import { loadSquadReport } from '@/lib/reports/load';
import { reportAuth, reportReply } from '@/lib/reports/http';

export async function GET(req: NextRequest) {
  const auth = await reportAuth(req);
  if ('error' in auth) return auth.error;
  const loaded = await loadSquadReport({ viewerId: auth.user.id });
  return reportReply(loaded.access, loaded.doc);
}
