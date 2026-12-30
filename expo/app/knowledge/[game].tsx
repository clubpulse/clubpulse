// Daily knowledge games: Umpire's Call and Scorecard Detective. The server sends today's
// questions without answers; answers are sent back in one go and marked there.

import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, ApiError } from '../../lib/api';
import { colors, display, fonts, spacing } from '../../constants/theme';

type Question = { prompt: string; options: string[]; clues?: string[] };
type Review = Array<{ correct: boolean; answer: string; why: string; points: number }>;
type Status = {
  game: string;
  title: string;
  blurb: string;
  maxAmount: number;
  note: string | null;
  questions: Question[] | null;
  played: { score: number; maxScore: number; amount: number; review: Review } | null;
};
type Result = { score: number; maxScore: number; amount: number; capped: boolean; card: boolean; review: Review };
type Answer = { choice: number; clues?: number };

export default function KnowledgeGameScreen() {
  const { game } = useLocalSearchParams<{ game: string }>();
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const load = useCallback(async () => {
    try {
      setStatus(await api<Status>(`/api/games/knowledge?game=${encodeURIComponent(game ?? '')}`));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load the game.');
    }
  }, [game]);

  useFocusEffect(useCallback(() => { if (game !== 'whoami') load(); }, [game, load]));

  if (game === 'whoami') return <Redirect href="/games" />;

  const questions = status?.questions ?? [];
  const q = questions[index];

  async function next() {
    if (picked === null || !q) return;
    const all = [...answers, { choice: picked }];
    if (index + 1 < questions.length) {
      setAnswers(all);
      setIndex(index + 1);
      setPicked(null);
      return;
    }
    setSending(true);
    try {
      setResult(await api<Result>('/api/games/knowledge', { method: 'POST', body: { game, answers: all } }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not send your answers. Please try again.');
    }
    setSending(false);
  }

  const done = result ?? (status?.played ? { ...status.played, capped: false, card: false } : null);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ title: status?.title ?? 'Game' }} />
      <ScrollView contentContainerStyle={styles.content}>
        {!status && !error && <ActivityIndicator size="large" color={colors.forest} style={{ marginTop: spacing.xxl }} />}
        {error && <View style={styles.card}><Text style={fonts.regular}>{error}</Text></View>}

        {status && !done && q && (
          <>
            <Text style={styles.kicker}>Question {index + 1} of {questions.length}</Text>
            {status.note && index === 0 && <Text style={fonts.small}>{status.note}</Text>}
            <Text style={styles.prompt}>{q.prompt}</Text>
            {q.options.map((o, i) => (
              <Pressable
                key={o}
                onPress={() => setPicked(i)}
                accessibilityRole="radio"
                accessibilityState={{ selected: picked === i }}
                style={[styles.option, picked === i && styles.optionOn]}
              >
                <Text style={styles.optionText}>{o}</Text>
              </Pressable>
            ))}
            <Pressable onPress={next} disabled={picked === null || sending} style={[styles.limeBtn, picked === null && { opacity: 0.4 }]} accessibilityRole="button">
              {sending ? <ActivityIndicator color={colors.ink} /> : <Text style={styles.limeBtnText}>{index + 1 < questions.length ? 'Next question' : 'See score'}</Text>}
            </Pressable>
          </>
        )}

        {done && (
          <>
            <Text style={styles.kicker}>{status?.title}</Text>
            <Text style={styles.score}>Score {done.score} of {done.maxScore}</Text>
            <Text style={fonts.title}>
              {done.amount > 0 ? `${done.amount} Scores` : done.capped ? 'Weekly Scores limit reached' : status?.maxAmount ? 'No Scores this time' : 'Played for fun'}
            </Text>
            {done.card && <Text style={[fonts.regular, { color: colors.forest }]}>A perfect round. You earned a scratch card.</Text>}
            {done.review.map((r, i) => (
              <View key={i} style={styles.card}>
                <Text style={styles.reviewHead}>{r.correct ? 'Right' : 'Not quite'}. {r.answer}</Text>
                <Text style={fonts.small}>{r.why}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.surface1, borderRadius: 6, borderWidth: 1, borderColor: colors.border as string, padding: spacing.lg },
  kicker: { fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.forest, fontWeight: '700' },
  prompt: { fontFamily: display.heavy, color: colors.text, fontSize: 32, lineHeight: 36 },
  option: { minHeight: 52, backgroundColor: colors.surface1, borderRadius: 6, borderWidth: 1, borderColor: colors.border as string, paddingVertical: 14, paddingHorizontal: spacing.lg, justifyContent: 'center' },
  optionOn: { borderColor: colors.forest, borderWidth: 2, backgroundColor: '#C6FF1A' },
  optionText: { color: '#0A1024', fontSize: 15, fontWeight: '700' },
  limeBtn: { backgroundColor: '#C6FF1A', borderRadius: 6, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  limeBtnText: { color: '#0A1024', fontSize: 15, fontWeight: '800' },
  reviewHead: { fontSize: 15, fontWeight: '700', marginBottom: 4, color: colors.text },
  score: { fontFamily: display.heavy, fontSize: 40, color: colors.text },
});
