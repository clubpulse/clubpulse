'use client';

import type { CoachingInsight } from '@/lib/types/coaching-insights';

const TYPES: Record<string, { label: string; color: string }> = {
  strength: { label: 'Strength', color: '#C6FF1A' },
  focus_area: { label: 'Focus area', color: '#FBBF24' },
  trend: { label: 'Trend', color: '#7DD3FC' },
  technique: { label: 'Technique', color: '#C4B5FD' },
};
const FALLBACK = { label: 'Insight', color: 'rgba(255,255,255,0.72)' };

/** Presentation of coaching observations. Fetching, realtime and acknowledgement stay in CoachingInsightsCard. */
export function CoachingInsightsView({ insights, saving, onAcknowledge }: { insights: CoachingInsight[]; saving: string | null; onAcknowledge?: (id: string) => void }) {
  return (
    <div className="p9a">
      <section className="p9a-obs" aria-labelledby="coaching-insights-heading">
        <div className="p9a-head">
          <div>
            <p className="p9a-eyebrow">AI coach</p>
            <h2 id="coaching-insights-heading" style={{ fontSize: 22 }}>Coaching insights</h2>
          </div>
        </div>
        {insights.length === 0 ? (
          <p className="p9a-obs-empty">Your first coaching insights will appear after your next match</p>
        ) : (
          <ul className="p9a-obs-list">
            {insights.map((insight) => {
              const t = TYPES[insight.insight_type] ?? FALLBACK;
              return (
                <li key={insight.id} className="p9a-obs-item" data-ack={insight.acknowledged ? 'true' : 'false'}>
                  <span className="p9a-tag" style={{ color: t.color }}>{t.label}</span>
                  <p>{insight.finding}</p>
                  <p className="p9a-obs-try"><b>Try: </b>{insight.recommendation}</p>
                  <div className="p9a-obs-foot">
                    {insight.acknowledged ? (
                      <span className="p9a-noted">Noted</span>
                    ) : (
                      <button type="button" className="p9a-primary" onClick={() => onAcknowledge?.(insight.id)} disabled={saving === insight.id}>Got it</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
