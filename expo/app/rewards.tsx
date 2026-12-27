// Rewards: five daily, five weekly and five monthly tasks, all different, plus a few "keep going"
// tasks. The tasks are drawn afresh each day, week and month and differ from player to player. Each one is something worth doing anyway (moving, learning, turning up, helping the club,
// playing), each reward is claimed once, and missing a day costs nothing. The server decides what
// is done; this screen only shows it and asks to claim.

import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../lib/api';
import { colors, display, fonts, radius, spacing, statNum } from '../constants/theme';

import { Glyph } from '../components/Glyph';
type Reward = { id: string; label: string; amount: number; ready: boolean; claimed: boolean };
type Goal = {
  key: string;
  icon: string;
  title: string;
  detail: string;
  progress: number;
  target: number;
  done: boolean;
  route?: string;
  reward?: Reward;
};
type PeriodRewards = { title: string; ends: string; goals: Goal[]; bonuses: Reward[]; extras: Goal[] };
type Period = 'daily' | 'weekly' | 'monthly';
type Question = { q: string; options: string[]; answered: { choice: number; correct: boolean; answer: number } | null };
type Response = {
  unavailable: string | null;
  rewards: Record<Period, PeriodRewards> | null;
  ready: number;
  question: Question | null;
};

const PERIODS: Period[] = ['daily', 'weekly', 'monthly'];
const ACCENT: Record<Period, string> = { daily: colors.brandSky, weekly: colors.success, monthly: colors.gold };

export default function RewardsScreen() {
  const router = useRouter();
  const [data, setData] = useState<Response | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; good: boolean } | null>(null);
  // Earned scratch cards waiting to be opened; null when cards are not on offer to this player
  const [cards, setCards] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<Response>('/api/rewards'));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load your rewards.');
    }
    try {
      const sc = await api<{ unavailable: string | null; gate: string | null; waiting: unknown[] }>('/api/scratch-cards');
      setCards(sc.unavailable || sc.gate === 'junior' ? null : sc.waiting.length);
    } catch {
      setCards(null); // an older server, or offline: the rewards themselves still show
    }
  }, []);

  // Reload whenever the screen comes back into view, so progress made elsewhere shows up
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const claim = async (reward: Reward) => {
    setBusy(reward.id);
    setNotice(null);
    try {
      const res = await api<{ amount: number; capped: boolean }>('/api/rewards/claim', { method: 'POST', body: { id: reward.id } });
      setNotice({
        good: true,
        text: `${res.amount} Scores added.`,
      });
    } catch (e) {
      setNotice({ good: false, text: e instanceof ApiError ? e.message : 'Could not claim this reward.' });
    }
    await load();
    setBusy(null);
  };

  const checkIn = async () => {
    setBusy('checkin');
    setNotice(null);
    try {
      const res = await api<{ day: number; amount: number; gotCard: boolean }>('/api/rewards/check-in', { method: 'POST' });
      setNotice({
        good: true,
        text: res.gotCard
          ? `Checked in: day ${res.day}. You earned a scratch card. Open it from Scratch cards above.`
          : res.amount > 0
            ? `Checked in: day ${res.day}. ${res.amount} Scores added.`
            : `Checked in: day ${res.day}.`,
      });
    } catch (e) {
      setNotice({ good: false, text: e instanceof ApiError ? e.message : 'Check-in failed.' });
    }
    await load();
    setBusy(null);
  };

  const answer = async (choice: number) => {
    setBusy('question');
    setNotice(null);
    try {
      await api('/api/rewards/question', { method: 'POST', body: { choice } });
    } catch (e) {
      setNotice({ good: false, text: e instanceof ApiError ? e.message : 'Could not save your answer.' });
    }
    await load();
    setBusy(null);
  };

  const claimControl = (r: Reward) =>
    r.claimed ? (
      <Text style={styles.claimed}>Claimed <Text style={statNum}>{r.amount}</Text> Scores</Text>
    ) : r.ready && r.amount > 0 ? (
      <Pressable onPress={() => claim(r)} disabled={busy !== null} style={styles.claimBtn}>
        {busy === r.id ? <ActivityIndicator color={colors.background} /> : <Text style={styles.claimBtnText}>Claim <Text style={statNum}>{r.amount}</Text> Scores</Text>}
      </Pressable>
    ) : (
      <Text style={styles.locked}><Text style={statNum}>{r.amount}</Text> Scores</Text>
    );

  const renderGoal = (period: Period, g: Goal, accent: string) => {
    const isCheckin = period === 'daily' && g.key === 'checkin';
    const isQuestion = period === 'daily' && g.key === 'question';
    const question = isQuestion ? data?.question ?? null : null;
    const pct = Math.round((g.progress / g.target) * 100);
    return (
      <View key={g.key} style={styles.goal}>
        <Glyph e={g.icon} size={22} />
        <View style={{ flex: 1 }}>
          <View style={styles.headRow}>
            <Text style={[styles.goalTitle, g.done && { color: colors.white }]}>{g.title}</Text>
            {g.reward ? (
              claimControl(g.reward)
            ) : g.done ? (
              <Ionicons name="checkmark-circle" size={18} color={accent} />
            ) : null}
          </View>
          {g.target > 1 && (
            <>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${pct}%`, backgroundColor: accent }]} />
              </View>
              {!g.done && (
                <Text style={[fonts.small, { marginTop: 4 }]}>
                  {g.progress.toLocaleString('en-GB')} of {g.target.toLocaleString('en-GB')}
                </Text>
              )}
            </>
          )}
          {!g.done && <Text style={[fonts.small, { marginTop: 4 }]}>{g.detail}</Text>}
          {!g.done && isCheckin && (
            <Pressable onPress={checkIn} disabled={busy !== null} style={[styles.smallBtn, { backgroundColor: accent }]}>
              {busy === 'checkin' ? <ActivityIndicator color={colors.background} /> : <Text style={styles.smallBtnText}>Check in</Text>}
            </Pressable>
          )}
          {question && (
            <View style={styles.question}>
              <Text style={styles.questionText}>{question.q}</Text>
              {question.options.map((option, i) => {
                const a = question.answered;
                const right = !!a && i === a.answer;
                const wrongPick = !!a && i === a.choice && !a.correct;
                return (
                  <Pressable
                    key={option}
                    onPress={() => answer(i)}
                    disabled={!!a || busy !== null}
                    style={[styles.option, right && styles.optionRight, wrongPick && styles.optionWrong]}
                  >
                    <Text style={[styles.optionText, right && { color: colors.success }, wrongPick && { color: colors.danger }]}>{option}</Text>
                  </Pressable>
                );
              })}
              {question.answered && (
                <Text style={[fonts.small, { marginTop: 6 }]}>{question.answered.correct ? 'Correct.' : 'Not this time. The right answer is in green.'}</Text>
              )}
            </View>
          )}
          {!g.done && g.route && (
            <Pressable onPress={() => router.push(g.route as never)} style={styles.linkBtn}>
              <Text style={[styles.linkBtnText, { color: accent }]}>Go there</Text>
              <Ionicons name="chevron-forward" size={13} color={accent} />
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
      >
        <View style={styles.head}>
          <Text accessibilityRole="header" style={styles.title}>Rewards</Text>
        </View>
        {!data && !error && <ActivityIndicator size="large" color={colors.gold} style={{ marginTop: spacing.xxl }} />}
        {error && (
          <View style={styles.card}>
            <Text style={fonts.regular}>{error}</Text>
            <Pressable onPress={load} style={styles.outlineBtn}>
              <Text style={styles.outlineBtnText}>Try again</Text>
            </Pressable>
          </View>
        )}
        {data?.unavailable && (
          <View style={styles.card}>
            <Text style={fonts.regular}>{data.unavailable}</Text>
          </View>
        )}
        {notice && (
          <View style={[styles.notice, { borderColor: notice.good ? colors.goldBorder : colors.danger }]}>
            <Text style={[fonts.regular, !notice.good && { color: colors.danger }]}>{notice.text}</Text>
          </View>
        )}

        <Pressable onPress={() => router.push('/badges' as never)} style={[styles.card, styles.headRow]} accessibilityRole="button">
          <Glyph e="sports-medal" size={22} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.goalTitle, { color: colors.white }]}>Honours Board</Text>
            <Text style={[fonts.small, { marginTop: 2 }]}>Badges for what you have achieved, to share</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
        </Pressable>

        {cards !== null && (
          <Pressable onPress={() => router.push('/scratch-cards' as never)} style={[styles.card, styles.headRow, cards > 0 && { borderColor: colors.gold }]}>
            <Glyph e="admission-tickets" size={22} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.goalTitle, { color: colors.white }]}>Scratch cards</Text>
              <Text style={[fonts.small, { marginTop: 2 }]}>
                {cards > 0 ? `${cards} to open` : 'Earned from streaks and milestones, never bought'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={cards > 0 ? colors.gold : colors.textSubtle} />
          </Pressable>
        )}

        {data?.rewards &&
          PERIODS.map((period) => {
            const section = data.rewards![period];
            const accent = ACCENT[period];
            return (
              <View key={period} style={styles.section}>
                <View style={styles.headRow}>
                  <Text accessibilityRole="header" style={styles.sectionTitle}>{section.title}</Text>
                  <Text style={fonts.small}>{section.ends}</Text>
                </View>

                {section.goals.map((g) => renderGoal(period, g, accent))}

                <View style={styles.divider} />
                {section.bonuses.map((r) => (
                  <View key={r.id} style={styles.rewardRow}>
                    <Text style={[fonts.small, { flex: 1 }, r.ready && !r.claimed && { color: colors.text }]} numberOfLines={1}>
                      {r.label}
                    </Text>
                    {claimControl(r)}
                  </View>
                ))}

                {section.extras.length > 0 && (
                  <>
                    <Text accessibilityRole="header" style={styles.extrasLabel}>Keep going</Text>
                    {section.extras.map((g) => renderGoal(period, g, accent))}
                  </>
                )}
              </View>
            );
          })}

        {data?.rewards && (
          <Text style={[fonts.small, { textAlign: 'center' }]}>
            Your tasks change every day, week and month, and step targets follow how much you usually walk. Miss a day and nothing is lost.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const HAIR = 'rgba(255,255,255,0.08)';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  head: { borderLeftWidth: 3, borderLeftColor: colors.gold, paddingLeft: 14 },
  title: { fontFamily: display.heavy, fontSize: 40, lineHeight: 42, letterSpacing: -0.3, textTransform: 'uppercase', color: colors.white },
  sectionTitle: { fontFamily: display.heavy, fontSize: 26, lineHeight: 28, letterSpacing: 0.2, textTransform: 'uppercase', color: colors.white },
  section: { borderTopWidth: 1, borderTopColor: HAIR, paddingTop: spacing.md, paddingBottom: spacing.sm },
  card: {
    backgroundColor: '#111936',
    borderRadius: radius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
    padding: spacing.lg,
  },
  notice: { backgroundColor: colors.surface2, borderRadius: radius.md, borderWidth: 1, padding: spacing.md },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },

  goal: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg, alignItems: 'flex-start' },
  goalIcon: { fontSize: 22, width: 28, textAlign: 'center' },
  goalTitle: { color: colors.text, fontSize: 15, fontWeight: '600', flex: 1 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surface2, marginTop: 8, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },

  smallBtn: { alignSelf: 'flex-start', borderRadius: radius.sm, paddingHorizontal: 16, paddingVertical: 8, marginTop: spacing.sm },
  smallBtnText: { color: colors.background, fontSize: 14, fontWeight: '800' },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 6, alignSelf: 'flex-start' },
  linkBtnText: { fontSize: 13, fontWeight: '700' },

  question: { marginTop: spacing.sm },
  questionText: { color: colors.white, fontSize: 15, fontWeight: '600', marginBottom: 4 },
  option: { borderRadius: radius.sm, borderWidth: 1, borderColor: colors.navyBorder, paddingVertical: 10, paddingHorizontal: 12, marginTop: 6 },
  optionRight: { borderColor: colors.success, backgroundColor: colors.successDim },
  optionWrong: { borderColor: colors.danger },
  optionText: { color: colors.text, fontSize: 14 },
  extrasLabel: { fontFamily: display.bold, color: colors.white, fontSize: 18, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: spacing.lg },

  divider: { height: 1, backgroundColor: HAIR, marginTop: spacing.lg, marginBottom: spacing.xs },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 40, marginTop: 4 },
  claimBtn: { backgroundColor: colors.gold, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 8, minWidth: 96, alignItems: 'center' },
  claimBtnText: { color: colors.background, fontSize: 14, fontWeight: '800' },
  claimed: { color: colors.success, fontSize: 13, fontWeight: '700' },
  locked: { color: colors.textSubtle, fontSize: 13, fontWeight: '700' },

  outlineBtn: {
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.navyBorder, paddingVertical: 12, alignItems: 'center', marginTop: spacing.md,
  },
  outlineBtnText: { color: colors.brandSky, fontSize: 15, fontWeight: '700' },
});
