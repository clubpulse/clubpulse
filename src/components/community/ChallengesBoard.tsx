'use client';

// Live Net Challenges, used only once COMMUNITY_ENABLED is on. If the API still says the
// network is closed, this shows the coming-soon panel instead of the raw error.

import { useCallback, useEffect, useState } from 'react';
import { ComingSoon } from '@/components/community/ComingSoon';
import { Glyph } from '@/components/icons/Glyph';

type Challenge = { id: string; title: string; detail: string | null; unit: string; mine: number | null; rank: number | null; entries: number };

const DISPLAY = "var(--font-syne), 'Barlow Condensed', sans-serif";
const CLOSED = /not open yet/i;

export function ChallengesBoard() {
  const [list, setList] = useState<Challenge[] | null>(null);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState('');
  const [score, setScore] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    const res = await fetch('/api/community/challenges');
    const json = await res.json().catch(() => null) as { error?: string; challenges?: Challenge[] } | null;
    if (!res.ok) {
      const message = typeof json?.error === 'string' ? json.error : 'Could not load challenges.';
      if (CLOSED.test(message)) return 'closed' as const;
      throw new Error(message);
    }
    return (json?.challenges ?? []) as Challenge[];
  }, []);

  useEffect(() => {
    let live = true;
    load()
      .then((result) => {
        if (!live) return;
        if (result === 'closed') setClosed(true);
        else setList(result);
      })
      .catch((e: unknown) => {
        if (live) setError(e instanceof Error ? e.message : 'Could not load challenges.');
      });
    return () => { live = false; };
  }, [load]);

  const enter = async (id: string) => {
    setNote('');
    const n = Number(score[id]);
    const res = await fetch('/api/community/challenges', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ challenge: id, score: n }) });
    const json = await res.json().catch(() => null) as { error?: string } | null;
    if (!res.ok) {
      const message = typeof json?.error === 'string' ? json.error : 'Could not save that just now.';
      if (CLOSED.test(message)) { setClosed(true); return; }
      setNote(message);
      return;
    }
    setScore((s) => ({ ...s, [id]: '' }));
    try {
      const result = await load();
      if (result === 'closed') setClosed(true);
      else setList(result);
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not load challenges.');
    }
  };

  if (closed) return <ComingSoon kind="challenges" />;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '8px 0 24px', fontFamily: "'Inter', sans-serif", display: 'grid', gap: 16, ['--mg-from' as string]: '#C6FF1A', ['--mg-to' as string]: '#C6FF1A' }}>
      <section className="mg-hero mg-in" style={{ padding: '28px 24px' }}>
        <div className="mg-dots" aria-hidden />
        <div className="mg-beam" aria-hidden />
        <Glyph e="direct-hit" size={42} />
        <h1 style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', lineHeight: 1.05, margin: '14px 0 8px', color: '#fff' }}>Net Challenges</h1>
        <p style={{ margin: 0, maxWidth: 520, fontSize: 16, lineHeight: 1.55, color: 'rgba(255,255,255,0.74)' }}>This week&apos;s net challenges. For senior players.</p>
      </section>
      {list === null && !error && <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)' }}>Loading challenges…</p>}
      {!!error && <p role="status" style={{ margin: 0, color: '#F87171' }}>{error}</p>}
      {!!note && <p role="status" style={{ margin: 0, color: 'rgba(255,255,255,0.74)' }}>{note}</p>}
      {list?.length === 0 && <p style={{ margin: 0, color: 'rgba(255,255,255,0.7)' }}>No challenge is open this week. Check back on Monday.</p>}
      {list?.map((c) => (
        <section key={c.id} className="mg-card mg-in" style={{ padding: 20, ['--mg-tint' as string]: '#C6FF1A' }}>
          <h2 style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 22, margin: '0 0 6px', color: '#fff' }}>{c.title}</h2>
          {!!c.detail && <p style={{ margin: '0 0 8px', color: 'rgba(255,255,255,0.7)', lineHeight: 1.5 }}>{c.detail}</p>}
          <p style={{ margin: '0 0 12px', color: 'rgba(255,255,255,0.8)' }}>{c.mine !== null ? `Your best: ${c.mine} ${c.unit}${c.rank ? `, #${c.rank} of ${c.entries}` : ''}` : `${c.entries} entered so far`}</p>
          <form onSubmit={(e) => { e.preventDefault(); void enter(c.id); }} style={{ display: 'flex', gap: 8 }}>
            <label style={{ flex: 1 }}>
              <input aria-label={`Score in ${c.unit}`} inputMode="numeric" value={score[c.id] ?? ''} onChange={(e) => setScore((s) => ({ ...s, [c.id]: e.target.value.replace(/[^0-9]/g, '') }))} placeholder={c.unit} style={{ width: '100%', padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.06)', color: '#fff' }} />
            </label>
            <button type="submit" className="mg-btn" disabled={!score[c.id]} style={!score[c.id] ? { opacity: 0.5 } : undefined}>Enter</button>
          </form>
        </section>
      ))}
    </div>
  );
}
