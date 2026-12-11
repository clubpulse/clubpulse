'use client';

import { useState } from 'react';
import { AGE_BANDS, FITNESS, type AgeBand } from '@/lib/wellness/fitness';

export function FitnessBrowser({ initial }: { initial: AgeBand | null }) {
  const [band, setBand] = useState<AgeBand | null>(initial);
  const chosen = FITNESS.find((b) => b.key === band);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <label htmlFor="age-band" style={{ fontWeight: 700 }}>Age group</label>
      <select id="age-band" value={band ?? ''} onChange={(e) => setBand((e.target.value || null) as AgeBand | null)}
        style={{ maxWidth: 280, padding: 10, borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', background: '#07102B', color: '#fff' }}>
        <option value="">Choose an age group</option>
        {AGE_BANDS.map((key) => {
          const item = FITNESS.find((b) => b.key === key)!;
          return <option key={key} value={key}>{item.label}</option>;
        })}
      </select>
      {chosen && (
        <div>
          <p style={{ marginTop: 0, color: 'rgba(255,255,255,0.7)' }}>{chosen.note}</p>
          {chosen.blocks.map((block) => (
            <section key={block.key} style={{ marginTop: 12, padding: 16, borderRadius: 16, border: '1px solid rgba(255,255,255,0.1)' }}>
              <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>{block.title}</h2>
              <ol style={{ margin: 0, paddingLeft: 18 }}>{block.steps.map((step) => <li key={step} style={{ marginBottom: 6 }}>{step}</li>)}</ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
