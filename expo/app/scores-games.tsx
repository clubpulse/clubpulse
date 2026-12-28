import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ApiError } from '../lib/api';
import { colors, fonts, spacing, tabularNums } from '../constants/theme';

type State = { games: Record<string, { played: boolean; locked: string | null; amount: number }> };
type Quiz = { questions: Array<{ q: string; options: string[] }> };

export default function ScoresGamesScreen() {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  function load() {
    api<State>('/api/games/daily').then(setState).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load the games.'));
  }
  useEffect(load, []);

  async function act(action: string, extra: object = {}) {
    setError(null);
    try {
      const res = await api<Record<string, unknown>>('/api/games/daily', { method: 'POST', body: { action, ...extra } });
      if (action === 'quiz') { setQuiz(res as unknown as Quiz); setAnswers([]); return; }
      if (action === 'hilo') { setNotice(`${(res as { a?: { name: string; runs: number }; b?: { name: string } }).a?.name} has ${(res as { a?: { runs: number } }).a?.runs}. Higher or lower than ${(res as { b?: { name: string } }).b?.name}?`); return; }
      const amount = typeof res.amount === 'number' ? res.amount : 0;
      setNotice(amount ? `+${amount} Scores` : 'Played.');
      setQuiz(null);
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not play that.');
    }
  }

  const line = (key: string, label: string) => {
    const g = state?.games[key];
    return <Text style={fonts.small}>{label}{g?.played ? ' · played' : ''}{g?.locked ? ` · ${g.locked}` : ''}</Text>;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <Text style={fonts.heading} accessibilityRole="header">Daily Scores</Text>
        <Text style={fonts.small}>One go at each game today. Nothing is staked.</Text>
        {error && <Text style={{ color: colors.danger }} accessibilityLiveRegion="polite">{error}</Text>}
        {notice && <Text style={[tabularNums, { color: colors.success }]} accessibilityLiveRegion="polite">{notice}</Text>}
        {line('spin', 'Spin')}
        <Pressable onPress={() => act('spin')} accessibilityRole="button" style={styles.btn}><Text style={styles.btnText}>Spin</Text></Pressable>
        {line('quiz', 'Quiz')}
        {!quiz && <Pressable onPress={() => act('quiz')} accessibilityRole="button" style={styles.btn}><Text style={styles.btnText}>Open the quiz</Text></Pressable>}
        {quiz?.questions.map((q, qi) => (
          <View key={q.q}>
            <Text style={fonts.regular}>{q.q}</Text>
            {q.options.map((o, oi) => (
              <Pressable key={o} onPress={() => setAnswers((a) => { const n = [...a]; n[qi] = oi; return n; })} accessibilityRole="button" accessibilityState={{ selected: answers[qi] === oi }} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ color: answers[qi] === oi ? colors.gold : colors.text }}>{o}</Text>
              </Pressable>
            ))}
          </View>
        ))}
        {quiz && <Pressable onPress={() => act('quiz-submit', { answers })} accessibilityRole="button" style={styles.btn}><Text style={styles.btnText}>Submit quiz</Text></Pressable>}
        {line('timing', 'Middle It')}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[0, 1, 2, 3].map((n) => <Pressable key={n} onPress={() => act('timing', { middled: n })} accessibilityRole="button" style={styles.btn}><Text style={[styles.btnText, tabularNums]}>{n} middled</Text></Pressable>)}
        </View>
        {line('hilo', 'Higher or lower')}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => act('hilo')} accessibilityRole="button" style={styles.btn}><Text style={styles.btnText}>Start</Text></Pressable>
          <Pressable onPress={() => act('hilo-pick', { higher: true })} accessibilityRole="button" style={styles.btn}><Text style={styles.btnText}>Higher</Text></Pressable>
          <Pressable onPress={() => act('hilo-pick', { higher: false })} accessibilityRole="button" style={styles.btn}><Text style={styles.btnText}>Lower</Text></Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = {
  btn: { backgroundColor: colors.gold, borderRadius: 8, minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' as const, alignItems: 'center' as const },
  btnText: { color: colors.background, fontWeight: '800' as const },
};
