'use client';

import { useEffect, useState } from 'react';

type Question = { prompt: string; options: string[]; clues?: string[] };
type Review = Array<{ correct: boolean; answer: string; why: string; points: number }>;
type Status = { title: string; blurb: string; note: string | null; questions: Question[] | null; played: { score: number; maxScore: number; review: Review } | null };

const HEADING = { fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800 } as const;

const UMPIRE_FIXTURE: Status = {
  title: "Umpire's Call",
  blurb: 'Five decisions. What would you give?',
  note: null,
  questions: [
    { prompt: 'The batter misses the ball and it hits the pad in line with the stumps. What is the decision?', options: ['Not out', 'Out, lbw', 'Wide', 'No ball'] },
    { prompt: 'The ball pitches outside leg stump and hits the pad. What is the decision?', options: ['Out, lbw', 'Not out', 'Bye', 'Wide'] },
  ],
  played: null,
};

export function KnowledgePlay({ game, preview = false }: { game: string; preview?: boolean }) {
  const [status, setStatus] = useState<Status | null>(preview ? UMPIRE_FIXTURE : null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<{ choice: number; clues?: number }>>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [clues, setClues] = useState(1);
  const [review, setReview] = useState<Review | null>(null);
  const [score, setScore] = useState<string | null>(null);

  useEffect(() => {
    if (preview) return;
    let live = true;
    fetch(`/api/games/knowledge?game=${encodeURIComponent(game)}`)
      .then((r) => r.json())
      .then((j) => { if (!live) return; if (j.error) setError(j.error); else setStatus(j); })
      .catch(() => { if (live) setError('Could not load this game.'); });
    return () => { live = false; };
  }, [game, preview]);

  const questions = status?.questions ?? [];
  const q = questions[index];
  const done = review ?? status?.played?.review ?? null;

  async function next() {
    if (picked === null || !q) return;
    const all = [...answers, q.clues ? { choice: picked, clues } : { choice: picked }];
    if (index + 1 < questions.length) {
      setAnswers(all); setIndex(index + 1); setPicked(null); setClues(1); return;
    }
    if (preview) {
      setReview(all.map((a, i) => ({ correct: a.choice === 1, answer: questions[i]?.options[1] ?? 'Out, lbw', why: 'The pad was in line and the batter missed the ball.', points: a.choice === 1 ? 1 : 0 })));
      setScore(`${all.filter((a) => a.choice === 1).length} of ${questions.length}`);
      return;
    }
    const res = await fetch('/api/games/knowledge', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game, answers: all }) });
    const body = await res.json();
    if (!res.ok) { setError(body.error ?? 'Could not mark that round.'); return; }
    setReview(body.review);
    setScore(`${body.score} of ${body.maxScore}${body.amount ? `. ${body.amount} Scores` : ''}`);
  }

  if (error) return <p role="alert">{error}</p>;
  if (!status) return <p>Loading</p>;
  if (done) {
    const shown = score ?? `${status.played?.score} of ${status.played?.maxScore}`;
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <p style={{ margin: 0, fontSize: 13, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E' }}>{status.title}</p>
        <h1 style={{ ...HEADING, margin: 0, fontSize: 40, lineHeight: 1 }}>Score {shown}</h1>
        <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 10 }}>
          {done.map((r, i) => (
            <li key={i} style={{ padding: 14, border: '1px solid rgba(16,18,17,0.12)', background: '#fff' }}>
              <p style={{ margin: 0, fontWeight: 700 }}>{r.correct ? 'Right' : 'Not quite'}. {r.answer}</p>
              <p style={{ margin: '6px 0 0', color: '#3d4440' }}>{r.why}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  if (!q) return <p>Nothing to play right now.</p>;
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <p style={{ margin: 0, color: '#3d4440' }}>{status.blurb}</p>
      {status.note && <p style={{ margin: 0, color: '#3d4440' }}>{status.note}</p>}
      <p style={{ margin: 0, fontSize: 13, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E' }}>Question {index + 1} of {questions.length}</p>
      <h1 style={{ ...HEADING, margin: 0, fontSize: 32, lineHeight: 1.1 }}>{q.prompt}</h1>
      {q.clues && (
        <div>
          <ol>{q.clues.slice(0, clues).map((c) => <li key={c}>{c}</li>)}</ol>
          {clues < q.clues.length && <button type="button" onClick={() => setClues(clues + 1)}>Another clue</button>}
        </div>
      )}
      <div role="radiogroup" aria-label="Answers" style={{ display: 'grid', gap: 8 }}>
        {q.options.map((o, i) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={picked === i}
            onClick={() => setPicked(i)}
            style={{
              minHeight: 52, textAlign: 'left', padding: '12px 14px', borderRadius: 6, cursor: 'pointer',
              border: picked === i ? '2px solid #10251E' : '1px solid rgba(16,18,17,0.18)',
              background: picked === i ? '#C6FF1A' : '#fff', color: '#0A1024', fontWeight: 700,
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={picked === null}
        onClick={() => void next()}
        style={{ minHeight: 48, border: 0, borderRadius: 6, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, cursor: picked === null ? 'not-allowed' : 'pointer', opacity: picked === null ? 0.5 : 1 }}
      >
        {index + 1 === questions.length ? 'See score' : 'Next question'}
      </button>
    </div>
  );
}
