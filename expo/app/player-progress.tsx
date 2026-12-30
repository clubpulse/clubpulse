// Form Guide: for a coach, the players they work with and each one's technique progress. Opening
// a player shows, for each kind of analysis they have saved, the latest against the one before
// and the trend across their recent sessions. The same view as the coach tab on the website.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { colors, display, radius, spacing, tabularNums, v7 } from '../constants/theme';
import { EmptyState, ErrorState, LoadingState, Notice, StatusTag, WsPage, type Tone } from '../components/workspaces/Kit';
import { downloadReport } from '../lib/reports';

type Change = { key: string; label: string; now: number; before: number; text: string };
type Comparison = { when: string | null; headline: string; better: Change[]; worse: Change[]; same: Change[] };
type Direction = 'improving' | 'slipping' | 'steady' | 'mixed';
type Trend = { marks: number[]; direction: Direction; text: string; measures: Array<{ key: string; label: string; direction: Direction; text: string }> };
type Progress = { kind: string; when: string | null; sessions: number; overall: number; comparison: Comparison | null; trend: Trend | null };
type Player = { id: string; name: string; sessions: number };
type Loaded = { state: 'loading' } | { state: 'ready'; progress: Progress[] } | { state: 'error'; message: string };

const AMBER = '#FBBF24';
const FOREST = '#10251E';
// Bars are scaled between the lowest and highest mark in the run, so a small rise is still visible
const barHeight = (mark: number, all: number[]) => {
  const lo = Math.min(...all); const hi = Math.max(...all);
  return hi === lo ? 70 : 30 + (70 * (mark - lo)) / (hi - lo);
};
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export default function PlayerProgressScreen() {
  // `player` opens one student's own progress (from a row in Reviews or My Students); without it the whole roster shows
  const { player: only } = useLocalSearchParams<{ player?: string }>();
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Record<string, Loaded>>({});

  const load = useCallback(async () => {
    try { setPlayers((await api<{ players: Player[] }>('/api/analysis/player-progress')).players); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your players.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = useCallback(async (id: string) => {
    if (open === id) return setOpen(null);
    setOpen(id);
    if (loaded[id]?.state === 'ready') return;
    setLoaded((l) => ({ ...l, [id]: { state: 'loading' } }));
    try {
      const d = await api<{ progress: Progress[] }>(`/api/analysis/player-progress?player=${id}`);
      setLoaded((l) => ({ ...l, [id]: { state: 'ready', progress: d.progress } }));
    } catch (e) {
      setLoaded((l) => ({ ...l, [id]: { state: 'error', message: e instanceof Error ? e.message : 'Could not load this player.' } }));
    }
  }, [open, loaded]);

  const shownPlayers = only ? players?.filter((p) => p.id === only) : players;
  useEffect(() => { if (only && players && open !== only && players.some((p) => p.id === only)) void toggle(only); }, [only, players, open, toggle]);

  return (
    <WsPage intro="Technique analyses saved by players you have a confirmed or completed session with."
      onRefresh={async () => { setLoaded({}); setOpen(null); await load(); }}>
      {error && <ErrorState message={error} onRetry={load} />}
      {!players && !error && <LoadingState label="Loading your players" />}
      {shownPlayers?.length === 0 && !error && <EmptyState title="No players yet" body="A player appears here once you confirm a session with them." />}

      {shownPlayers?.map((p) => {
        const state = loaded[p.id];
        const isOpen = open === p.id;
        return (
          <View key={p.id} style={styles.card}>
            <Pressable onPress={() => toggle(p.id)} style={({ pressed }) => [styles.head, pressed && { backgroundColor: '#FFFFFF' }]} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} accessibilityLabel={`${p.name}. ${isOpen ? 'Hide' : 'Show'} progress`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{p.name}</Text>
                <Text style={styles.meta}>{p.sessions} {p.sessions === 1 ? 'session' : 'sessions'} with you</Text>
              </View>
              <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted as string} />
            </Pressable>

            {isOpen && state?.state === 'loading' && <LoadingState label="Loading progress" />}
            {isOpen && state?.state === 'error' && <View style={styles.pad}><Notice tone="bad">{state.message}</Notice></View>}
            {isOpen && state?.state === 'ready' && state.progress.length === 0 && <View style={styles.pad}><Text style={styles.body}>{p.name} has not saved a technique analysis yet.</Text></View>}
            {isOpen && state?.state === 'ready' && (
              <Pressable onPress={() => { void downloadReport(`/api/reports/progress?player=${encodeURIComponent(p.id)}`, 'shiftup-progress.pdf').catch(() => null); }} accessibilityRole="button" accessibilityLabel="Download report" style={{ margin: 12, minHeight: 48, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', backgroundColor: '#C6FF1A', borderRadius: 6 }}>
                <Ionicons name="download-outline" size={18} color="#0A1024" />
                <Text style={{ color: '#0A1024', fontWeight: '800' }}>Download report</Text>
              </Pressable>
            )}
            {isOpen && state?.state === 'ready' && state.progress.map((g) => <Kind key={g.kind} g={g} />)}
          </View>
        );
      })}
    </WsPage>
  );
}

const DIRECTION_TONE: Record<Direction, Tone> = { improving: 'good', slipping: 'warn', mixed: 'neutral', steady: 'neutral' };
const DIRECTION_WORD: Record<Direction, string> = { improving: 'Improving', slipping: 'Slipping', mixed: 'Mixed', steady: 'Steady' };

function Kind({ g }: { g: Progress }) {
  const c = g.comparison;
  const groups = c ? ([['What got better', c.better, colors.success], ['What did not get better', c.worse, AMBER], ['About the same', c.same, colors.textMuted as string]] as const) : [];
  return (
    <View style={styles.kind}>
      <Text style={styles.kindTitle}>{g.kind}</Text>
      <Text style={styles.meta}>Latest <Text style={styles.mark}>{g.overall}</Text>/100{g.when ? ` on ${day(g.when)}` : ''} · {g.sessions} saved</Text>

      {!c ? (
        <Text style={styles.body}>Only one saved so far. The comparison appears after the next one.</Text>
      ) : (
        <>
          <Text style={styles.headline}>{c.headline}</Text>
          {groups.map(([title, list, tone]) => list.length > 0 && (
            <View key={title} style={{ gap: 6 }}>
              <Text style={[styles.groupTitle, { color: tone }]}>{title}</Text>
              {list.map((x) => (
                <Text key={x.key} style={styles.body}><Text style={styles.strong}>{x.label}</Text> ({x.before} to {x.now}): {x.text}</Text>
              ))}
            </View>
          ))}
        </>
      )}

      {g.trend && (
        <View style={styles.trend}>
          <Text style={[styles.groupTitle, { color: FOREST }]}>The trend</Text>
          <View style={styles.bars} accessible accessibilityLabel={g.trend.text}>
            {g.trend.marks.map((mark, i) => (
              <View key={i} style={styles.barSlot}>
                <View style={{ height: `${barHeight(mark, g.trend!.marks)}%`, borderRadius: 2, backgroundColor: i === g.trend!.marks.length - 1 ? FOREST : 'rgba(16,37,30,0.28)' }} />
              </View>
            ))}
          </View>
          <Text style={styles.body}>{g.trend.text}</Text>
          {g.trend.measures.map((m) => (
            <View key={m.key} style={{ gap: 2 }}>
              <StatusTag label={`${m.label}: ${DIRECTION_WORD[m.direction]}`} tone={DIRECTION_TONE[m.direction]} />
              <Text style={styles.body}>{m.text}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface1, borderRadius: radius.md, borderWidth: 1, borderColor: v7.rule, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 64, paddingHorizontal: spacing.lg },
  pad: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: '#3d4440', ...tabularNums },
  mark: { fontFamily: display.heavy, fontSize: 18, color: colors.text },
  kind: { borderTopWidth: 1, borderTopColor: v7.ruleStrong, padding: spacing.lg, gap: spacing.sm },
  kindTitle: { fontFamily: display.bold, fontSize: 18, color: colors.text },
  headline: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 2 },
  groupTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  body: { fontSize: 14, lineHeight: 20, color: colors.text },
  strong: { fontWeight: '700', color: colors.text },
  trend: { gap: spacing.sm, marginTop: spacing.xs },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 44 },
  barSlot: { flex: 1, maxWidth: 44, height: '100%', justifyContent: 'flex-end' },
});
