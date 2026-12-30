import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { unauthorized } from '@/lib/utils/http';
import { renderReportPdf, pdfResponse } from './document';
import type { Access } from './access';
import type { ReportDoc } from './model';

export async function reportAuth(req: NextRequest) {
  const auth = await getRequestAuth(req);
  if (!auth.user) return { error: unauthorized() as NextResponse };
  const locked = await refuseIfLocked(auth.user.id);
  if (locked) return { error: locked };
  return { supabase: auth.supabase, user: auth.user };
}

export async function reportReply(access: Access, doc: ReportDoc | undefined): Promise<Response> {
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!doc) return NextResponse.json({ error: 'That report was not found.' }, { status: 404 });
  const bytes = await renderReportPdf(doc);
  return pdfResponse(bytes, doc.filename);
}
