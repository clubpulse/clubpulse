import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MAX_NOTE_BYTES, asNoteRows, audioPathFor, groupNotes, isUuid, mmss, validateNote } from '@/lib/analysis/ball-notes';

jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }));

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

describe('note validation', () => {
  it('needs text or audio', () => {
    expect(validateNote({})).toEqual({ ok: false, error: 'Add a voice note or write a few words.' });
    expect(validateNote({ text: '   ' }).ok).toBe(false);
  });
  it('accepts text up to 500 characters and rejects more', () => {
    expect(validateNote({ text: 'a'.repeat(500) })).toMatchObject({ ok: true, text: 'a'.repeat(500), audio: null });
    expect(validateNote({ text: 'a'.repeat(501) }).ok).toBe(false);
  });
  it('accepts webm, mp4 and mp3 voice notes up to 60 seconds and 5 MB', () => {
    expect(validateNote({ audio: { type: 'audio/webm;codecs=opus', size: 1000 }, durationSec: '12.4' })).toMatchObject({ ok: true, audio: { mime: 'audio/webm', ext: 'webm', durationSec: 12 } });
    expect(validateNote({ audio: { type: 'audio/mp4', size: 1000 }, durationSec: 60 }).ok).toBe(true);
    expect(validateNote({ audio: { type: 'audio/mpeg', size: 1000 }, durationSec: 5 }).ok).toBe(true);
    expect(validateNote({ audio: { type: 'audio/webm', size: 1000 }, durationSec: 61 }).ok).toBe(false);
    expect(validateNote({ audio: { type: 'audio/webm', size: MAX_NOTE_BYTES + 1 }, durationSec: 10 }).ok).toBe(false);
    expect(validateNote({ audio: { type: 'audio/ogg', size: 1000 }, durationSec: 10 }).ok).toBe(false);
    expect(validateNote({ audio: { type: 'audio/webm', size: 1000 }, durationSec: 0 }).ok).toBe(false);
  });
  it('keeps audio under the player and ball folders the storage policy checks', () => {
    expect(audioPathFor(A, B, A, 'webm')).toBe(`${A}/${B}/${A}.webm`);
    expect(isUuid(A)).toBe(true);
    expect(isUuid('../x')).toBe(false);
  });
});

describe('note grouping', () => {
  const n = (id: string, resultId: string, at: string) => ({ id, resultId, coachId: A, coachName: 'Coach', text: 't', audioUrl: null, durationSec: null, readAt: null, at });
  it('groups by ball, oldest first', () => {
    const g = groupNotes([n('b', B, '2026-01-02'), n('a', A, '2026-01-01'), n('c', B, '2026-01-01')]);
    expect(Object.keys(g).sort()).toEqual([A, B].sort());
    expect(g[B].map((x) => x.id)).toEqual(['c', 'b']);
    expect(g[A][0]).not.toHaveProperty('resultId');
  });
  it('drops malformed rows and formats time', () => {
    expect(asNoteRows([{ id: 'x' }, null, { id: A, analysis_result_id: B, created_at: 'now', coach_id: A }])).toHaveLength(1);
    expect(mmss(75)).toBe('1:15');
    expect(mmss(null)).toBe('0:00');
  });
});

describe('policies (migration text)', () => {
  const sql = read('supabase/migrations/20261218000001_ball_coach_notes.sql');
  it('creates the table, a private 5 MB audio bucket and strict policies', () => {
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.ball_coach_notes');
    expect(sql).toMatch(/'coach-ball-notes', 'coach-ball-notes', false, 5242880, ARRAY\['audio\/webm', 'audio\/mp4', 'audio\/mpeg'\]/);
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('REVOKE ALL ON public.ball_coach_notes FROM PUBLIC, anon, authenticated');
  });
  it('lets the player change read_at only', () => {
    expect(sql).toContain('GRANT UPDATE (read_at) ON public.ball_coach_notes TO authenticated');
    expect(sql).toMatch(/ball_coach_notes_player_read[\s\S]*player_id = \(SELECT auth\.uid\(\)\)/);
  });
  it('gates coach writes on a real, linked, same-club coach (DBS for under-18s via is_linked_coach)', () => {
    expect(sql).toContain('public.is_linked_coach(p_coach, p_player)');
    expect(sql).toMatch(/club_members c[\s\S]*club_members p ON p\.club_id = c\.club_id/);
    expect(sql).toMatch(/ball_coach_notes_insert[\s\S]*coach_id = \(SELECT auth\.uid\(\)\)[\s\S]*coach_may_note_ball/);
    expect(sql).toMatch(/ball_coach_notes_delete[\s\S]*coach_id = \(SELECT auth\.uid\(\)\)/);
    expect(sql).not.toMatch(/TO anon/);
  });
});

describe('routes', () => {
  it('validates before writing and answers the same for every refusal', () => {
    const post = read('src/app/api/balls/[ballId]/notes/route.ts');
    expect(post).toContain('validateNote');
    expect(post).toContain('refuseIfLocked');
    expect(post.match(/You cannot add a note to this ball\./g)?.length).toBeGreaterThanOrEqual(3);
  });
  it('only the player marks a note read, once', () => {
    const patch = read('src/app/api/balls/[ballId]/notes/[noteId]/read/route.ts');
    expect(patch).toContain(".eq('player_id', user.id)");
    expect(patch).toContain(".is('read_at', null)");
  });
  it('a coach cannot finish or change a player\'s session', () => {
    expect(read('src/app/api/analysis/sessions/[id]/finish/route.ts')).toContain("loaded.viewer !== 'player'");
  });
});

describe('notes UI', () => {
  const note = { id: A, coachId: B, coachName: 'Sam Coach', text: 'Keep your head still', audioUrl: 'https://x.test/a.webm', durationSec: 12, readAt: null, at: '2026-01-01T10:00:00Z' };
  it('shows the coach name, text and an audio player the player can play', async () => {
    const { CoachNotes } = await import('@/components/sessions/BallNotes');
    const html = renderToStaticMarkup(React.createElement(CoachNotes, { notes: [note], ballId: B, viewer: 'player' }));
    expect(html).toContain('Coach note');
    expect(html).toContain('Sam Coach');
    expect(html).toContain('Keep your head still');
    expect(html).toContain('aria-label="Play voice note"');
    expect(html).toContain('0:00 / 0:12');
    expect(html).toContain('role="progressbar"');
  });
  it('shows nothing when there are no notes', async () => {
    const { CoachNotes } = await import('@/components/sessions/BallNotes');
    expect(renderToStaticMarkup(React.createElement(CoachNotes, { notes: [], ballId: B, viewer: 'player' }))).toBe('');
  });
  it('the composer offers record, text and save for a coach', async () => {
    const { NoteComposer } = await import('@/components/sessions/BallNotes');
    const html = renderToStaticMarkup(React.createElement(NoteComposer, { ballId: B, ballNumber: 3 }));
    expect(html).toContain('Add voice or text note for ball 3');
    expect(html).toContain('Record voice note');
    expect(html).toContain('maxLength="500"');
    expect(html).toContain('Save note');
  });
  it('the report marks balls with notes, shows the composer only to coaches and falls back to text without a mic', () => {
    const view = read('src/components/sessions/SessionReportView.tsx');
    expect(view).toContain('data-note-dot');
    expect(view).toContain("viewer === 'coach' && <NoteComposer");
    expect(view).toContain("viewer === 'player' && <Link href=\"/analyse\"");
    const ui = read('src/components/sessions/BallNotes.tsx');
    expect(ui).toContain('Voice notes need microphone access. You can still send a text note.');
    expect(ui).toContain('MAX_NOTE_SECONDS');
    expect(ui).toContain('fetch(`/api/balls/${ballId}/notes/${id}/read`');
  });
});
