// POST /api/balls/[ballId]/notes   multipart: text?, audio? (webm, mp4 or mp3, up to 60 seconds and 5 MB), durationSec
// A linked coach adds a text and/or voice note to one of their player's balls. Row security is the real gate
// (coach_may_note_ball: real coach, linked, cleared DBS for under-18s, same club); this route validates and reports.
import { awardV1, ref as v1ref } from '@/lib/scores/v1';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { refuseIfLocked } from '@/lib/account/lock';
import { NOTE_BUCKET, audioPathFor, isUuid, validateNote } from '@/lib/analysis/ball-notes';

type Context = { params: Promise<{ ballId: string }> };

export async function POST(req: NextRequest, { params }: Context) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const { ballId } = await params;
  if (!isUuid(ballId)) return NextResponse.json({ error: 'Ball not found.' }, { status: 404 });

  let text: unknown; let file: File | null = null; let durationSec: unknown;
  try {
    const form = await req.formData();
    text = form.get('text');
    const f = form.get('audio');
    file = f instanceof File && f.size > 0 ? f : null;
    durationSec = form.get('durationSec');
  } catch {
    return NextResponse.json({ error: 'Send the note as a form.' }, { status: 400 });
  }

  const check = validateNote({ text, audio: file ? { type: file.type, size: file.size } : null, durationSec });
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  // Row security shows a linked coach the ball; anyone else sees nothing and gets the same answer.
  const { data: ball } = await supabase.from('analysis_results').select('id, user_id').eq('id', ballId).maybeSingle();
  const playerId = (ball as { user_id?: string } | null)?.user_id;
  if (!playerId || playerId === user.id) return NextResponse.json({ error: 'You cannot add a note to this ball.' }, { status: 403 });

  const noteId = crypto.randomUUID();
  let audioPath: string | null = null;
  if (check.audio && file) {
    audioPath = audioPathFor(playerId, ballId, noteId, check.audio.ext);
    const up = await supabase.storage.from(NOTE_BUCKET).upload(audioPath, file, { contentType: check.audio.mime, upsert: false });
    if (up.error) return NextResponse.json({ error: 'You cannot add a note to this ball.' }, { status: 403 });
  }

  const { data, error } = await supabase.from('ball_coach_notes').insert({
    id: noteId, analysis_result_id: ballId, player_id: playerId, coach_id: user.id,
    note_text: check.text, audio_path: audioPath, audio_duration_sec: check.audio?.durationSec ?? null,
  }).select('id').single();
  if (error || !data) {
    if (audioPath) await supabase.storage.from(NOTE_BUCKET).remove([audioPath]).catch(() => undefined);
    return NextResponse.json({ error: 'You cannot add a note to this ball.' }, { status: 403 });
  }
  // V1: +4 once for each note a Coach adds (the note is the real event)
  await awardV1(user.id, 'v1_coach_feedback', v1ref.feedback((data as { id: string }).id));
  return NextResponse.json({ id: (data as { id: string }).id }, { status: 201 });
}
