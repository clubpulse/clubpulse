// Pure. Coach notes pinned to one ball: what a note must look like, where its audio lives, and how notes group by ball.
// The database policies are the real gate (see 20261218000001_ball_coach_notes.sql); these checks give clear errors first.

export const MAX_NOTE_CHARS = 500;
export const MAX_NOTE_SECONDS = 60;
export const MAX_NOTE_BYTES = 5 * 1024 * 1024;
export const NOTE_MIME_EXT: Record<string, string> = { 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3' };
export const NOTE_BUCKET = 'coach-ball-notes';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

export type NoteInput = { text?: unknown; audio?: { type: string; size: number } | null; durationSec?: unknown };
export type NoteCheck =
  | { ok: true; text: string | null; audio: { mime: string; ext: string; durationSec: number } | null }
  | { ok: false; error: string };

/** A note needs text (1 to 500 characters), a short voice recording (up to 60 seconds, 5 MB), or both. */
export function validateNote(input: NoteInput): NoteCheck {
  const text = typeof input.text === 'string' ? input.text.trim() : '';
  if (text.length > MAX_NOTE_CHARS) return { ok: false, error: `Keep the note under ${MAX_NOTE_CHARS} characters.` };
  let audio: { mime: string; ext: string; durationSec: number } | null = null;
  if (input.audio) {
    const mime = input.audio.type.split(';')[0].trim().toLowerCase();
    const ext = NOTE_MIME_EXT[mime];
    if (!ext) return { ok: false, error: 'That audio format is not supported.' };
    if (input.audio.size <= 0) return { ok: false, error: 'The recording is empty.' };
    if (input.audio.size > MAX_NOTE_BYTES) return { ok: false, error: 'The recording is too big. Keep it under 60 seconds.' };
    const d = Math.round(Number(input.durationSec));
    if (!Number.isFinite(d) || d < 1) return { ok: false, error: 'The recording is too short.' };
    if (d > MAX_NOTE_SECONDS) return { ok: false, error: `Voice notes can be up to ${MAX_NOTE_SECONDS} seconds.` };
    audio = { mime, ext, durationSec: d };
  }
  if (!text && !audio) return { ok: false, error: 'Add a voice note or write a few words.' };
  return { ok: true, text: text || null, audio };
}

/** <player>/<ball>/<note>.<ext>. The first two folders are what the storage policy checks. */
export const audioPathFor = (playerId: string, resultId: string, noteId: string, ext: string) => `${playerId}/${resultId}/${noteId}.${ext}`;

export type NoteRow = {
  id: string; analysis_result_id: string; coach_id: string; note_text: string | null; audio_path: string | null;
  audio_duration_sec: number | null; read_at: string | null; created_at: string;
};
export type BallNote = {
  id: string; coachId: string; coachName: string; text: string | null; audioUrl: string | null; durationSec: number | null;
  readAt: string | null; at: string;
};

export function asNoteRows(data: unknown): NoteRow[] {
  if (!Array.isArray(data)) return [];
  return data.filter((r): r is NoteRow => !!r && typeof r === 'object' && isUuid((r as NoteRow).id) && isUuid((r as NoteRow).analysis_result_id) && typeof (r as NoteRow).created_at === 'string');
}

/** Notes by ball, oldest first inside each ball. */
export function groupNotes(notes: Array<BallNote & { resultId: string }>): Record<string, BallNote[]> {
  const out: Record<string, BallNote[]> = {};
  for (const { resultId, ...note } of [...notes].sort((a, b) => a.at.localeCompare(b.at))) (out[resultId] ??= []).push(note);
  return out;
}

export const mmss = (sec: number | null) => { const s = Math.max(0, Math.round(sec ?? 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
