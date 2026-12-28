'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { CoachingInsight } from '@/lib/types/coaching-insights';
import { CoachingInsightsView } from '@/components/phase09a/CoachingInsightsView';
import '@/components/phase09a/p9a.css';

const SHOWN = 3;

export function CoachingInsightsCard({ playerId, initialInsights }: { playerId: string; initialInsights: CoachingInsight[] }) {
  const [insights, setInsights] = useState(initialInsights);
  const [saving, setSaving] = useState<string | null>(null);

  // New insights arrive live once a completed match has been processed (RLS limits this to the player's own rows)
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`coaching_insights:${playerId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'coaching_insights', filter: `player_id=eq.${playerId}` },
        (payload) => {
          const insight = payload.new as CoachingInsight;
          setInsights((prev) =>
            prev.some((i) => i.id === insight.id)
              ? prev
              : [insight, ...prev].sort((a, b) => b.generated_at.localeCompare(a.generated_at)).slice(0, SHOWN),
          );
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [playerId]);

  async function acknowledge(id: string) {
    setSaving(id);
    const res = await fetch('/api/ai/insights', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    setSaving(null);
    if (res.ok) setInsights((prev) => prev.map((i) => (i.id === id ? { ...i, acknowledged: true } : i)));
  }

  return <CoachingInsightsView insights={insights} saving={saving} onAcknowledge={acknowledge} />;
}
