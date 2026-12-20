'use client';

// One Cricket IQ bite: the rule, on-field cues, a five-minute drill with a link into Net Plan, an optional credited
// external clip, and the ten-second check. Answering saves the bite as done.

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { practiseHref, readLabel, type IqBite } from '@/lib/academy/cricket-iq';
import { Glyph } from '@/components/icons/Glyph';
import { PillarBadge, iqCard } from '@/components/academy/iq/ui';

const eyebrow = { margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#2DD4BF' } as const;

export function IqBiteView({ bite, alreadyDone }: { bite: IqBite; alreadyDone: boolean }) {
  const router = useRouter();
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<{ correct: boolean; explanation: string; correctIndex: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function answer(i: number) {
    if (busy || result) return;
    setPicked(i); setBusy(true); setError(null);
    try {
      const res = await fetch('/api/academy/iq', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'complete', biteId: bite.id, answer: i }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Could not save that. Please try again.');
      setResult(json); router.refresh();
    } catch (e) { setPicked(null); setError(e instanceof Error ? e.message : 'Could not save that.'); }
    finally { setBusy(false); }
  }

  return (
    <article data-iq-detail={bite.id} style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <PillarBadge pillar={bite.pillar} />
        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>{readLabel(bite)} read</span>
      </div>

      <section style={{ ...iqCard, display: 'grid', gap: 6, borderColor: 'rgba(198,255,26,0.45)' }}>
        <p style={{ ...eyebrow, color: '#C6FF1A' }}>The rule</p>
        <p style={{ margin: 0, fontSize: 18, lineHeight: 1.45, fontWeight: 700 }}>{bite.rule}</p>
      </section>

      <section style={{ ...iqCard, display: 'grid', gap: 8 }}>
        <p style={eyebrow}>On-field cues</p>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, fontSize: 15, lineHeight: 1.5 }}>
          {bite.cues.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </section>

      <section style={{ ...iqCard, display: 'grid', gap: 8 }}>
        <p style={eyebrow}>{bite.drill.minutes}-minute drill</p>
        <strong style={{ fontSize: 17 }}>{bite.drill.title}</strong>
        <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6, fontSize: 15, lineHeight: 1.5 }}>
          {bite.drill.steps.map((s) => <li key={s}>{s}</li>)}
        </ol>
        <Link href={practiseHref(bite)} data-iq-practise style={{ minHeight: 48, display: 'grid', placeItems: 'center', borderRadius: 12, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16, textDecoration: 'none', padding: '0 16px' }}>
          Practise in Net Plan
        </Link>
      </section>

      {bite.externalExample && (
        <a href={bite.externalExample.url} target="_blank" rel="noopener noreferrer" data-iq-external style={{ ...iqCard, display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#fff' }}>
          <ExternalLink aria-hidden size={18} color="#2DD4BF" />
          <span style={{ display: 'grid', gap: 2 }}>
            <strong style={{ fontSize: 15 }}>Watch pro example: {bite.externalExample.label}</strong>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>{bite.externalExample.credit}. Opens in a new tab.</span>
          </span>
        </a>
      )}

      <section aria-label="10-second check" style={{ ...iqCard, display: 'grid', gap: 10 }}>
        <p style={eyebrow}>10-second check</p>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45 }}>{bite.check.scenario}</p>
        <div role="group" style={{ display: 'grid', gap: 8 }}>
          {bite.check.options.map((o, i) => {
            const right = result && i === result.correctIndex;
            const wrong = result && picked === i && !result.correct;
            return (
              <button key={o} type="button" disabled={busy || !!result} onClick={() => answer(i)} data-iq-option={i}
                style={{ minHeight: 48, textAlign: 'left', padding: '10px 14px', borderRadius: 12, fontSize: 15, fontWeight: 600, cursor: result ? 'default' : 'pointer', color: right ? '#0A1024' : '#fff', background: right ? '#C6FF1A' : 'transparent', border: `1px solid ${wrong ? '#F8509A' : right ? '#C6FF1A' : 'rgba(255,255,255,0.3)'}` }}>
                {o}
              </button>
            );
          })}
        </div>
        {error && <p role="alert" style={{ margin: 0, fontSize: 14, color: '#F8509A' }}>{error}</p>}
        {result && (
          <div role="status" data-iq-result={result.correct ? 'right' : 'wrong'} style={{ display: 'grid', gap: 6, background: '#F0E2BE', color: '#0A1024', borderRadius: 12, padding: 12 }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Glyph e={result.correct ? 'white-heavy-check-mark' : 'electric-light-bulb'} size={18} motion="none" colour="#0A1024" />
              {result.correct ? 'Spot on.' : 'Not this time.'} Bite done.
            </strong>
            <span style={{ fontSize: 14, lineHeight: 1.45 }}>{result.explanation}</span>
          </div>
        )}
        {!result && alreadyDone && <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>You have done this bite. Answer again any time.</p>}
      </section>

      <Link href="/academy/iq" style={{ color: '#2DD4BF', fontWeight: 700, textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>All Cricket IQ bites</Link>
    </article>
  );
}
