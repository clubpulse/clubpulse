// PATCH /api/balls/[ballId]/notes/[noteId]/read
// The player marks a coach note as heard or read. Only read_at can change, and only on their own note (column grant + policy).
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isUuid } from '@/lib/analysis/ball-notes';

type Context = { params: Promise<{ ballId: string; noteId: string }> };

export async function PATCH(_req: NextRequest, { params }: Context) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  const { ballId, noteId } = await params;
  if (!isUuid(ballId) || !isUuid(noteId)) return NextResponse.json({ error: 'Note not found.' }, { status: 404 });

  const { data, error } = await supabase.from('ball_coach_notes')
    .update({ read_at: new Date().toISOString() })
    .eq('id', noteId).eq('analysis_result_id', ballId).eq('player_id', user.id).is('read_at', null)
    .select('id');
  if (error) return NextResponse.json({ error: 'Could not mark the note.' }, { status: 400 });
  // Already read counts as done
  return NextResponse.json({ ok: true, changed: ((data ?? []) as unknown[]).length });
}
