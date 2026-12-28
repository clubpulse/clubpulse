import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { api } from '../../lib/api';
import { colors, display, v7 } from '../../constants/theme';
import { EmptyState, Figure, FigureRow, LoadingState, Panel, SectionLabel, StatusTag, WsPage, Wrap } from '../../components/workspaces/Kit';

type CoachDetail = {
  id: string;
  full_name: string;
  bio: string | null;
  ecb_level: number | null;
  dbs_verified: boolean;
  hourly_rate: number | null;
  specialisations: string[];
  rating: number | null;
  sessions_count: number;
  availability: string[];
};

export default function CoachDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [coach, setCoach] = useState<CoachDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api<CoachDetail>(`/api/coaches/${id}`)
      .then(setCoach)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <WsPage>
        <Stack.Screen options={{ title: 'Coach', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.white }} />
        <LoadingState label="Loading coach" />
      </WsPage>
    );
  }

  if (!coach) {
    return (
      <WsPage>
        <Stack.Screen options={{ title: 'Coach', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.white }} />
        <EmptyState title="Coach not found." />
      </WsPage>
    );
  }

  return (
    <WsPage>
      <Stack.Screen options={{ title: coach.full_name, headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.white }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {coach.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.name} accessibilityRole="header">{coach.full_name}</Text>
          <Wrap>
            {coach.ecb_level != null && <Text style={styles.level}>ECB Level {coach.ecb_level}</Text>}
            {coach.dbs_verified && <StatusTag label="DBS verified" tone="good" />}
          </Wrap>
        </View>
      </View>

      <FigureRow>
        {coach.rating != null && <Figure label="Rating" value={coach.rating.toFixed(1)} />}
        <Figure label="Sessions" value={coach.sessions_count} />
        {coach.hourly_rate != null && <Figure label="Scores per hour" value={coach.hourly_rate} />}
      </FigureRow>

      {coach.bio && (
        <Panel>
          <SectionLabel>About</SectionLabel>
          <Text style={styles.body}>{coach.bio}</Text>
        </Panel>
      )}

      {coach.specialisations.length > 0 && (
        <Panel>
          <SectionLabel>Specialisations</SectionLabel>
          <Wrap>
            {coach.specialisations.map((s) => <Text key={s} style={styles.spec}>{s}</Text>)}
          </Wrap>
        </Panel>
      )}

      <Panel>
        <SectionLabel>Availability</SectionLabel>
        {coach.availability.length === 0 ? (
          <Text style={styles.body}>No regular slots listed yet.</Text>
        ) : (
          coach.availability.map((slot) => <Text key={slot} style={styles.body}>{slot}</Text>)
        )}
      </Panel>

      <Text style={styles.note}>
        To book a session, speak to {coach.full_name.split(' ')[0]} or your club. Booking in the app is coming.
      </Text>
    </WsPage>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: v7.graphite, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: display.heavy, color: colors.white, fontSize: 28 },
  name: { fontFamily: display.heavy, fontSize: 28, lineHeight: 30, color: colors.white },
  level: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.85)' },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  spec: { fontSize: 13, fontWeight: '600', color: colors.white, borderWidth: 1, borderColor: v7.ruleStrong, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  note: { fontSize: 13, lineHeight: 19, color: colors.textMuted, textAlign: 'center' },
});
