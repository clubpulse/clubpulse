import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { UpsellBanner } from '../../components/UpsellBanner';
import { useAuth } from '../../hooks/useAuth';
import { useRoles } from '../../hooks/useRoles';
import { api } from '../../lib/api';
import { colors, display, radius, spacing, tabularNums, v7 } from '../../constants/theme';
import { EmptyState, LoadingState, Notice, StatusTag } from '../../components/workspaces/Kit';
import { BackBar } from '../../components/BackBar';

type Coach = {
  id: string;
  full_name: string;
  bio: string | null;
  ecb_level: number | null;
  dbs_verified: boolean;
  hourly_rate: number | null;
  specialisations: string[];
  rating: number | null;
  sessions_count: number;
};

export default function CoachesScreen() {
  const { user } = useAuth();
  const { isCoach } = useRoles();
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<Coach[]>('/api/coaches');
      setCoaches(data ?? []);
      setError(null);
    } catch {
      setError('Could not load coaches. Pull down to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <BackBar />
        <LoadingState label="Loading coaches" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BackBar />
      <FlatList
        data={coaches}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.white} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.lg }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.h1} accessibilityRole="header">Coaches</Text>
              <Text style={styles.intro}>Find and book a coach.</Text>
            </View>
            {error && <Notice tone="bad">{error}</Notice>}

            {/* Show own coaching profile if user is a coach */}
            {isCoach && user && (
              <View style={[styles.card, styles.own]}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(user.user_metadata?.full_name ?? 'You').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.name}>{user.user_metadata?.full_name ?? 'You'}</Text>
                  <StatusTag label="Your profile" tone="good" />
                </View>
              </View>
            )}

            <UpsellBanner trigger="coach_ai_tease" compact />
            <Text style={styles.label} accessibilityRole="header">Available coaches</Text>
          </View>
        }
        ListEmptyComponent={<EmptyState title="No coaches yet" body="Coaches appear here once your club has approved them." />}
        renderItem={({ item }) => <CoachCard coach={item} />}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      />
    </SafeAreaView>
  );
}

function CoachCard({ coach }: { coach: Coach }) {
  const ecbLabel = coach.ecb_level != null ? `ECB Level ${coach.ecb_level}` : null;
  const facts = [coach.rating != null ? `Rating ${coach.rating.toFixed(1)}` : null, `${coach.sessions_count} sessions`].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/coach/[id]', params: { id: coach.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${coach.full_name}${ecbLabel ? `, ${ecbLabel}` : ''}${coach.dbs_verified ? ', DBS verified' : ''}`}
      style={({ pressed }) => [styles.card, { flexDirection: 'column', alignItems: 'stretch' }, pressed && { backgroundColor: 'rgba(255,255,255,0.06)' }]}
    >
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {coach.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.name} numberOfLines={1}>{coach.full_name}</Text>
          <View style={styles.meta}>
            {ecbLabel && <Text style={styles.metaText}>{ecbLabel}</Text>}
            {coach.dbs_verified && <StatusTag label="DBS verified" tone="good" />}
          </View>
        </View>
        {coach.hourly_rate != null && (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.rate}>{coach.hourly_rate}</Text>
            <Text style={styles.metaText}>Scores an hour</Text>
          </View>
        )}
      </View>

      {coach.bio && <Text style={styles.bio} numberOfLines={2}>{coach.bio}</Text>}

      {coach.specialisations.length > 0 && (
        <View style={styles.meta}>
          {coach.specialisations.slice(0, 3).map((s) => <Text key={s} style={styles.spec}>{s}</Text>)}
        </View>
      )}

      <Text style={styles.metaText}>{facts}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  h1: { fontFamily: display.heavy, fontSize: 30, lineHeight: 34, color: colors.white, letterSpacing: -0.4 },
  intro: { fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.78)' },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' },
  card: { backgroundColor: v7.carbon, borderRadius: radius.md, borderWidth: 1, borderColor: v7.rule, padding: spacing.lg, gap: spacing.sm, flexDirection: 'row', alignItems: 'center' },
  own: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: v7.graphite, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: display.bold, color: colors.white, fontSize: 18 },
  name: { fontSize: 16, fontWeight: '700', color: colors.white },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  metaText: { fontSize: 12, color: 'rgba(255,255,255,0.72)', ...tabularNums },
  rate: { fontFamily: display.heavy, fontSize: 24, color: colors.white, fontVariant: ['tabular-nums'] },
  bio: { fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.85)' },
  spec: { fontSize: 12, fontWeight: '600', color: colors.white, borderWidth: 1, borderColor: v7.ruleStrong, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
});
