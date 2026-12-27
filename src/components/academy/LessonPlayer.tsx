'use client';

import { useState, useTransition } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { submitLessonAction } from '@/lib/actions/academy';

type Props = { id: string; questions: Array<{ q: string; options: string[] }>; passed: boolean; trackKey: string; scores: number };
type Done = Extract<Awaited<ReturnType<typeof submitLessonAction>>, { ok: true }>;

const card: CSSProperties = { background: '#121A36', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 18, padding: 22, display: 'grid', gap: 12 };
const eyebrow: CSSProperties = { margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#2DD4BF' };
const text: CSSProperties = { margin: 0, fontSize: 16, lineHeight: 1.6, color: 'rgba(255,255,255,0.86)' };
const cta: CSSProperties = { background: '#C6FF1A', color: '#0A1024', border: 0, borderRadius: 12, minHeight: 52, padding: '0 20px', fontWeight: 800, fontSize: 16, cursor: 'pointer' };

export function LessonPlayer({ id, questions, passed, trackKey, scores }: Props) {
  const [picked, setPicked] = useState<Array<number | null>>(questions.map(() => null));
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ready = picked.every((p) => p !== null);

  return (
    <section aria-label="Check your understanding" style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'grid', gap: 6 }}>
        <h2 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 24, letterSpacing: '-0.02em' }}>Check your understanding</h2>
        {passed && !done && <p style={{ ...text, fontSize: 15, color: 'rgba(255,255,255,0.72)' }}>You have already passed this one. You can try again for practice; Scores are paid once.</p>}
      </div>

      {questions.map((q, qi) => {
        const r = done?.results[qi];
        return (
          <div key={qi} role="radiogroup" aria-label={`Question ${qi + 1}`} style={card}>
            <p style={eyebrow}>Q{qi + 1}</p>
            <p style={{ ...text, color: '#fff', fontWeight: 600 }}>{q.q}</p>
            <div style={{ display: 'grid', gap: 8 }}>
              {q.options.map((o, oi) => {
                const on = picked[qi] === oi;
                const right = !!done && oi === r?.answer;
                const wrong = !!done && on && oi !== r?.answer;
                const border = right ? '#C6FF1A' : wrong ? '#F8509A' : on ? '#C6FF1A' : 'rgba(255,255,255,0.18)';
                const fill = right ? 'rgba(198,255,26,0.14)' : wrong ? 'rgba(248,80,154,0.12)' : on ? 'rgba(198,255,26,0.08)' : '#0A1024';
                return (
                  <button
                    key={oi}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!!done}
                    data-option-state={right ? 'right' : wrong ? 'wrong' : on ? 'selected' : 'idle'}
                    onClick={() => setPicked((p) => p.map((x, i) => (i === qi ? oi : x)))}
                    style={{ width: '100%', minHeight: 52, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', padding: '10px 14px', borderRadius: 12, border: `1px solid ${border}`, background: fill, color: '#fff', fontSize: 16, lineHeight: 1.4, cursor: done ? 'default' : 'pointer' }}
                  >
                    <span aria-hidden style={{ flexShrink: 0, width: 20, height: 20, borderRadius: 999, border: `2px solid ${border}`, display: 'grid', placeItems: 'center' }}>
                      {(on || right) && <span style={{ width: 10, height: 10, borderRadius: 999, background: wrong ? '#F8509A' : '#C6FF1A' }} />}
                    </span>
                    <span style={{ flex: 1 }}>{o}</span>
                    {done && (right || wrong) && <span style={{ fontSize: 12, fontWeight: 700, color: right ? '#C6FF1A' : '#F8509A' }}>{right ? 'Correct' : 'Your answer'}</span>}
                  </button>
                );
              })}
            </div>
            {done && r && (
              <p style={{ ...text, fontSize: 15 }}><strong style={{ color: r.correct ? '#C6FF1A' : '#fff' }}>{r.correct ? 'Right. ' : 'Not quite. '}</strong>{r.why}</p>
            )}
          </div>
        );
      })}

      {!done && (
        <button
          type="button"
          disabled={!ready || pending}
          style={{ ...cta, opacity: !ready || pending ? 0.5 : 1, cursor: !ready || pending ? 'default' : 'pointer' }}
          onClick={() => start(async () => { setError(null); const res = await submitLessonAction(id, picked as number[]); if (res.ok) setDone(res); else setError(res.error); })}
        >
          {pending ? 'Marking' : 'Check my answers'}
        </button>
      )}
      {error && <p role="alert" style={{ ...text, color: '#F8509A' }}>{error}</p>}
      {done && (
        <div role="status" style={{ ...card, borderColor: done.passed ? 'rgba(198,255,26,0.35)' : 'rgba(255,255,255,0.10)' }}>
          <p style={{ ...text, color: '#fff' }}><strong>{done.score} out of 3.</strong> {done.passed ? 'Passed.' : 'You need two right to pass. Have another look at the points above and try again.'}</p>
          {done.firstPass && scores > 0 && done.amount > 0 && <p style={text}>You earned {done.amount} Scores for passing this lesson.</p>}
          {done.trackBonus > 0 && <p style={text}>Track finished: {done.trackBonus} bonus Scores.</p>}
          {done.trackDone && <p style={text}>You have finished {done.trackDone}. <Link href={`/academy/certificate/${trackKey}`} style={{ color: '#2DD4BF', fontWeight: 700 }}>Open your certificate</Link>.</p>}
          {done.badges.includes('academy-graduate') && <p style={text}>You are now an Academy Graduate. <Link href="/academy/certificate/graduate" style={{ color: '#2DD4BF', fontWeight: 700 }}>Open your graduate certificate</Link>.</p>}
          {!done.passed && <button type="button" style={cta} onClick={() => { setDone(null); setPicked(questions.map(() => null)); }}>Try again</button>}
        </div>
      )}
    </section>
  );
}
