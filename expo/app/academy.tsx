// The Academy: short lessons in four tracks, each with a three-question check, plus a personal
// weekly practice plan. This screen shows the level, the plan and every lesson.

import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { StateNotice } from '../components/StateNotice';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../lib/api';
import type { Academy } from '../lib/academy';
import { colors, display, fonts, radius, spacing, statNum } from '../constants/theme';

export default function AcademyScreen() {
  const router = useRouter();
  const [data, setData] = useState<Academy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<Academy>('/api/academy'));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load the Academy.');
    }
  }, []);

  // Reload on return so a lesson just passed shows as done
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

  const openLesson = (id: string) => router.push({ pathname: '/lesson/[id]', params: { id } });
  const openNext = (href: string) => {
    const lesson = href.match(/\/academy\/lessons\/([^/]+)/);
    if (lesson) return openLesson(lesson[1]);
    if (href === '/academy/plan') return router.push('/academy-plan');
    router.push('/academy-plan');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
      >
        <View style={styles.head}>
          <Text accessibilityRole="header" style={styles.title}>Academy</Text>
        </View>
        {!data && !error && <StateNotice kind="loading" title="Loading the Academy" />}
        {error && (
          <View style={styles.card}>
            <Text style={fonts.regular}>{error}</Text>
            <Pressable onPress={load} style={styles.outlineBtn}>
              <Text style={styles.outlineBtnText}>Try again</Text>
            </Pressable>
          </View>
        )}

        {data && (
          <>
            {data.unavailable && (
              <View style={styles.card}>
                <Text style={fonts.small}>{data.unavailable}</Text>
              </View>
            )}

            {data.next && (
              <View style={[styles.card, { borderLeftColor: colors.gold }]}>
                <Text style={[fonts.small, { color: colors.forest, fontWeight: '700' }]}>{data.next.kicker}</Text>
                <Text style={styles.level}>{data.next.title}</Text>
                <Text style={[fonts.small, { marginTop: 4 }]}>{data.next.detail}</Text>
                <Pressable onPress={() => openNext(data.next!.href)} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>{data.next.button}</Text>
                </Pressable>
              </View>
            )}

            <Pressable onPress={() => router.push({ pathname: '/web', params: { path: '/academy/iq', title: 'Cricket IQ' } })} style={styles.card}>
              <Text style={fonts.title}>Cricket IQ</Text>
              <Text style={[fonts.small, { marginTop: 4 }]}>Twelve short reads: one rule, one drill, one quick check.</Text>
            </Pressable>

            <View style={styles.card}>
              <Text style={fonts.small}>Your level</Text>
              <Text style={styles.level}>{data.level.title}</Text>
              <Text style={[fonts.small, { marginTop: 6 }]}><Text style={[statNum, styles.count]}>{data.level.passed}</Text> of <Text style={[statNum, styles.count]}>{data.level.total}</Text> lessons passed</Text>
              <Pressable onPress={() => router.push('/academy-progress')} style={styles.outlineBtn}>
                <Text style={styles.outlineBtnText}>Your progress</Text>
              </Pressable>
            </View>

            {(data.assignments ?? []).slice(0, 2).length > 0 && (
              <View style={styles.card}>
                <Text style={fonts.title}>From your coach</Text>
                {(data.assignments ?? []).slice(0, 2).map((a) => (
                  <Pressable key={a.id} onPress={() => a.lessonId ? openLesson(a.lessonId) : router.push('/academy-plan')} style={styles.lessonRow}>
                    <Text style={[styles.lessonTitle, { flex: 1 }]}>{a.title}</Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
                  </Pressable>
                ))}
              </View>
            )}

            <View style={styles.card}>
              <Text style={fonts.title}>Lessons</Text>
              {data.tracks.map((t) => (
                <View key={t.key}>
                  <Pressable onPress={() => setOpen(open === t.key ? null : t.key)} style={styles.lessonRow} accessibilityRole="button">
                    <Text style={[styles.lessonTitle, { flex: 1 }]}>{t.title}</Text>
                    <Text style={[fonts.small, statNum, styles.count]}>{t.done}/{t.total}</Text>
                  </Pressable>
                  {open === t.key && t.lessons.map((l) => (
                    <Pressable key={l.id} onPress={() => openLesson(l.id)} style={[styles.lessonRow, { paddingLeft: spacing.md }]}>
                      <Ionicons name={l.passed ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={l.passed ? colors.success : colors.textSubtle} />
                      <Text style={[styles.lessonTitle, { flex: 1 }]}>{l.title}</Text>
                    </Pressable>
                  ))}
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Pressable onPress={() => router.push('/academy-pathways')} style={styles.lessonRow}><Text style={styles.lessonTitle}>Skill pathways</Text><Ionicons name="chevron-forward" size={16} color={colors.textSubtle} /></Pressable>
              <Pressable onPress={() => router.push('/games')} style={styles.lessonRow}><Text style={styles.lessonTitle}>Play</Text><Ionicons name="chevron-forward" size={16} color={colors.textSubtle} /></Pressable>
              <Pressable onPress={() => router.push('/scores-games')} style={styles.lessonRow}><Text style={styles.lessonTitle}>Daily Scores games</Text><Ionicons name="chevron-forward" size={16} color={colors.textSubtle} /></Pressable>
              <Pressable onPress={() => router.push('/qualifications')} style={styles.lessonRow}><Text style={styles.lessonTitle}>Qualifications</Text><Ionicons name="chevron-forward" size={16} color={colors.textSubtle} /></Pressable>
              {data.coach && <Pressable onPress={() => router.push('/academy-coach')} style={styles.lessonRow}><Text style={styles.lessonTitle}>Coach desk</Text><Ionicons name="chevron-forward" size={16} color={colors.textSubtle} /></Pressable>}
            </View>

            {(data.juniors ?? []).length > 0 && (
              <View style={styles.card}>
                <Text style={fonts.title}>Your juniors</Text>
                {(data.juniors ?? []).map((j) => (
                  <Pressable key={j.userId} onPress={() => router.push({ pathname: '/academy-junior', params: { id: j.userId } })} style={styles.lessonRow}>
                    <Text style={[styles.lessonTitle, { flex: 1 }]}>{j.name}</Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const TEAL = '#2DD4BF';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  head: { borderLeftWidth: 3, borderLeftColor: TEAL, paddingLeft: 14 },
  title: { fontFamily: display.heavy, fontSize: 40, lineHeight: 42, letterSpacing: -0.3, textTransform: 'uppercase', color: colors.text },
  count: { fontSize: 18, color: colors.text },
  card: {
    backgroundColor: '#111936', borderRadius: radius.md, borderLeftWidth: 3, borderLeftColor: TEAL, padding: spacing.lg,
  },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  level: { color: colors.forest, fontFamily: display.heavy, fontSize: 28, textTransform: 'uppercase', marginTop: 2 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surface2, marginTop: spacing.md, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.gold },
  lessonRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', marginTop: spacing.sm,
  },
  lessonTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  primaryBtn: { backgroundColor: colors.gold, borderRadius: radius.md, paddingVertical: 13, alignItems: 'center', marginTop: spacing.md },
  primaryBtnText: { color: colors.background, fontSize: 15, fontWeight: '800' },
  outlineBtn: {
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.navyBorder, paddingVertical: 12, alignItems: 'center', marginTop: spacing.md,
  },
  outlineBtnText: { color: colors.forest, fontSize: 15, fontWeight: '700' },
});
