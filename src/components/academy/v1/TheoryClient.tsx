'use client';
// A5 Theory (swipe cards, then 2-3 match scenarios) and A6 scenario result. The scenario check gives feedback but
// never blocks: Theory counts as done when the player reaches the end of it.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Lesson } from '@/lib/academy-v1/content';
import { Illustration, card, eyebrow, primaryButton, quietButton } from '@/components/academy/v1/ui';

type TheoryCard = { key: string; title: string; body: string; href?: string | null };

export function TheoryClient({ lessonId, theory, alreadyDone }: { lessonId: string; theory: NonNullable<Lesson['theory']>; alreadyDone: boolean }) {
  const cards: TheoryCard[] = [
    { key: 'how', title: 'How it works', body: theory.howItWorks },
    { key: 'when', title: 'When to use it', body: theory.whenToUse },
    ...(theory.law && theory.law.text ? [{ key: 'law', title: theory.law.label ? `The Law: ${theory.law.label}` : 'The Law', body: theory.law.text, href: theory.law.url }] : []),
    { key: 'best', title: 'What the best do', body: theory.whatTheBestDo },
  ];
  const steps = cards.length + 2; // cards, illustration, scenarios
  const [step, setStep] = useState(0);
  const [answered, setAnswered] = useState<Record<number, 'shown' | 'got' | 'retry'>>({});
  const [marked, setMarked] = useState(alreadyDone);
  const [error, setError] = useState<string | null>(null);
  const touch = useRef<number | null>(null);
  const atEnd = step === steps - 1;

  useEffect(() => {
    if (!atEnd || marked) return;
    fetch('/api/academy/v1/progress', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lessonId, part: 'theory' }) })
      .then((r) => { if (r.ok) setMarked(true); else setError('Your progress could not be saved. You can carry on.'); })
      .catch(() => setError('You are offline. Your progress will save when you are back.'));
  }, [atEnd, marked, lessonId]);

  const go = (d: number) => setStep((s) => Math.max(0, Math.min(steps - 1, s + d)));
  return (
    <div style={{ display: 'grid', gap: 14 }} data-academy-screen="A5"
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); }}>
      <div role="progressbar" aria-label="Lesson progress" aria-valuetext={`Card ${step + 1} of ${steps}`} aria-valuemin={1} aria-valuemax={steps} aria-valuenow={step + 1} style={{ display: 'flex', gap: 6 }}>
        {Array.from({ length: steps }, (_, i) => <span key={i} style={{ height: 4, flex: 1, borderRadius: 0, background: i <= step ? '#0B5E57' : 'rgba(16,18,17,0.14)', transition: 'background .3s' }} />)}
      </div>
      {step < cards.length && (
        <article key={cards[step].key} style={{ ...card, display: 'grid', gap: 8, animation: 'academy-fade 300ms ease-out both' }} data-theory-card={cards[step].key}>
          <h2 style={{ margin: 0, fontSize: 20 }}>{cards[step].title}</h2>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55 }}>{cards[step].body}</p>
          {cards[step].href && <a href={cards[step].href!} target="_blank" rel="noreferrer" style={{ color: '#10251E', fontWeight: 700 }}>Read the Law</a>}
        </article>
      )}
      {step === cards.length && <div style={{ animation: 'academy-fade 300ms ease-out both' }}><Illustration brief={theory.illustrationBrief} /></div>}
      {atEnd && (
        <section style={{ display: 'grid', gap: 12, animation: 'academy-fade 300ms ease-out both' }} aria-label="Match scenarios" data-academy-screen="A6">
          <p style={eyebrow}>Match scenarios</p>
          <p style={{ margin: 0, fontSize: 14, color: '#3d4440' }}>Think about each one, then check. This does not block you.</p>
          {theory.scenarios.map((s, i) => {
            const a = answered[i];
            return (
              <div key={i} style={{ ...card, display: 'grid', gap: 8 }} data-scenario={i + 1}>
                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>{s.q}</p>
                {!a && <button type="button" onClick={() => setAnswered({ ...answered, [i]: 'shown' })} style={quietButton}>Show the answer</button>}
                {a && (
                  <>
                    <p style={{ margin: 0, padding: 12, borderRadius: 0, background: 'rgba(16,37,30,0.06)', fontSize: 15, lineHeight: 1.5 }}><strong>Answer.</strong> {s.a}</p>
                    {a === 'shown' && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" onClick={() => setAnswered({ ...answered, [i]: 'got' })} style={{ ...quietButton, flex: 1 }}>I had that</button>
                        <button type="button" onClick={() => setAnswered({ ...answered, [i]: 'retry' })} style={{ ...quietButton, flex: 1 }}>Not quite</button>
                      </div>
                    )}
                    {a === 'got' && <span style={{ color: '#10251E', fontSize: 14, fontWeight: 700 }}>Good.</span>}
                    {a === 'retry' && <button type="button" onClick={() => { const n = { ...answered }; delete n[i]; setAnswered(n); }} style={quietButton}>Try this one again</button>}
                  </>
                )}
              </div>
            );
          })}
          {error && <p role="status" style={{ margin: 0, color: '#9D174D' }}>{error}</p>}
          <Link href={`/academy/lesson/${lessonId}`} style={primaryButton} data-theory-done={marked ? 'true' : 'false'}>Theory done. Back to the lesson</Link>
        </section>
      )}
      {!atEnd && (
        <div style={{ display: 'flex', gap: 8 }}>
          {step > 0 && <button type="button" onClick={() => go(-1)} style={{ ...quietButton, flex: 1 }}>Back</button>}
          <button type="button" onClick={() => go(1)} style={{ ...primaryButton, flex: 2 }}>Next</button>
        </div>
      )}
      {atEnd && step > 0 && <button type="button" onClick={() => go(-1)} style={quietButton}>Back</button>}
      <style>{`@keyframes academy-fade { from { opacity: 0; transform: translateY(6px); } } @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`}</style>
    </div>
  );
}
