import { NextRequest } from 'next/server';
import { loadParentReport } from '@/lib/reports/load';
import { reportAuth, reportReply } from '@/lib/reports/http';

export async function GET(req: NextRequest) {
  const auth = await reportAuth(req);
  if ('error' in auth) return auth.error;
  const child = req.nextUrl.searchParams.get('child') ?? '';
  const loaded = await loadParentReport({ viewerId: auth.user.id, childId: child });
  return reportReply(loaded.access, loaded.doc);
}
