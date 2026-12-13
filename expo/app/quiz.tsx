// Academy: the 3-question quick quiz. Graded on the server.

import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { colors, fonts, radius, spacing } from '../constants/theme';

type Q = { q: string; options: string[] };

export default function Quiz() {
  const [qs, setQs] = useState<Q[] | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  const [result, setResult] = useState<{ correct: number; right: number[] } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<{ questions: Q[] }>('/api/academy/quiz').then((r) => setQs(r.questions)).catch((e) => setError(e instanceof Error ? e.message : 'Could not load the quiz.')); }, []);

  const pick = async (qi: number, oi: number) => {
    if (result) return;
    const next = [...picks]; next[qi] = oi; setPicks(next);
    if (qs && qs.every((_, i) => typeof next[i] === 'number')) {
      try { setResult(await api('/api/academy/quiz', { method: 'POST', body: { answers: next } })); } catch (e) { setError(e instanceof Error ? e.message : 'Could not check your answers.'); }
    }
  };

  return (
    <Screen title="Quick quiz" intro="Three questions.">
      {!qs && !error && <Text style={fonts.small}>Loading…</Text>}
      {!!error && <Text style={fonts.small}>{error}</Text>}
      {qs?.map((q, qi) => (
        <GlowCard key={qi} tint="#A78BFA">
          <Text style={fonts.title}>{qi + 1}. {q.q}</Text>
          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            {q.options.map((o, oi) => {
              const chosen = picks[qi] === oi;
              const right = result ? result.right[qi] === oi : false;
              const bg = result ? (right ? '#34D399' : chosen ? '#F87171' : 'rgba(255,255,255,0.08)') : chosen ? '#A78BFA' : 'rgba(255,255,255,0.08)';
              return (
                <Pressable key={oi} onPress={() => pick(qi, oi)} accessibilityRole="button" accessibilityState={{ selected: chosen }} style={{ backgroundColor: bg, borderRadius: radius.md, padding: 12 }}>
                  <Text style={{ color: bg.startsWith('rgba') ? colors.white : '#0A1024', fontWeight: '600' }}>{o}</Text>
                </Pressable>
              );
            })}
          </View>
        </GlowCard>
      ))}
      {result && <GlowCard tint="#34D399"><Text style={fonts.title} accessibilityLiveRegion="polite">You got {result.correct} of 3.</Text></GlowCard>}
    </Screen>
  );
}
