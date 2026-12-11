'use client';

import { useEffect, useState } from 'react';

type Question = { prompt: string; options: string[]; clues?: string[] };
type Review = Array<{ correct: boolean; answer: string; why: string; points: number }>;
type Status = { title: string; blurb: string; note: string | null; questions: Question[] | null; played: { score: number; maxScore: number; review: Review } | null };

export function KnowledgePlay({ game }: { game: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<{ choice: number; clues?: number }>>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [clues, setClues] = useState(1);
  const [review, setReview] = useState<Review | null>(null);
  const [score, setScore] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/games/knowledge?game=${encodeURIComponent(game)}`)
      .then((r) => r.json())
      .then((j) => { if (!live) return; if (j.error) setError(j.error); else setStatus(j); })
      .catch(() => { if (live) setError('Could not load this game.'); });
    return () => { live = false; };
  }, [game]);

  const questions = status?.questions ?? [];
  const q = questions[index];
  const done = review ?? status?.played?.review ?? null;

  async function next() {
    if (picked === null || !q) return;
    const all = [...answers, q.clues ? { choice: picked, clues } : { choice: picked }];
    if (index + 1 < questions.length) {
      setAnswers(all); setIndex(index + 1); setPicked(null); setClues(1); return;
    }
    const res = await fetch('/api/games/knowledge', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game, answers: all }) });
    const body = await res.json();
    if (!res.ok) { setError(body.error ?? 'Could not mark that round.'); return; }
    setReview(body.review);
    setScore(`${body.score} of ${body.maxScore}${body.amount ? ` · +${body.amount} Scores` : ''}`);
  }

  if (error) return <p role="alert">{error}</p>;
  if (!status) return <p>Loading…</p>;
  if (done) {
    return (
      <div>
        <p><strong>{status.title}.</strong> {score ?? `${status.played?.score} of ${status.played?.maxScore}`}</p>
        <ol>{done.map((r, i) => <li key={i}>{r.correct ? 'Right' : 'Not quite'}. {r.answer}. {r.why}</li>)}</ol>
      </div>
    );
  }
  if (!q) return <p>Nothing to play right now.</p>;
  return (
    <div>
      <p>{status.blurb}</p>
      {status.note && <p>{status.note}</p>}
      <p><strong>{index + 1} of {questions.length}.</strong> {q.prompt}</p>
      {q.clues && (
        <div>
          <ol>{q.clues.slice(0, clues).map((c) => <li key={c}>{c}</li>)}</ol>
          {clues < q.clues.length && <button type="button" onClick={() => setClues(clues + 1)}>Another clue</button>}
        </div>
      )}
      {q.options.map((o, i) => (
        <div key={o}><label><input type="radio" name="opt" checked={picked === i} onChange={() => setPicked(i)} /> {o}</label></div>
      ))}
      <button type="button" disabled={picked === null} onClick={next} style={{ marginTop: 12 }}>{index + 1 === questions.length ? 'Submit' : 'Next'}</button>
    </div>
  );
}
