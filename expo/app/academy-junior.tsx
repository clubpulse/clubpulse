import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { api, ApiError } from '../lib/api';
import { colors, fonts, spacing } from '../constants/theme';

type ViewModel = {
  name: string;
  level: string;
  passed: number;
  total: number;
  tracks: Array<{ title: string; done: number; total: number }>;
  plan: { title: string; summary: string } | null;
  assigned: string[];
  certificates: string[];
};

export default function JuniorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [view, setView] = useState<ViewModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<ViewModel>(`/api/academy/junior/${encodeURIComponent(id ?? '')}`)
      .then(setView)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'This Academy view is closed.'));
  }, [id]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        {!view && !error && <ActivityIndicator size="large" color={colors.forest} />}
        {error && <Text style={{ color: colors.danger }}>{error}</Text>}
        {view && (
          <View style={{ gap: spacing.md }}>
            <Text style={fonts.heading}>{view.name}</Text>
            <Text style={fonts.regular}>{view.level} · {view.passed} of {view.total} lessons passed</Text>
            <Text style={fonts.title}>Lessons</Text>
            {view.tracks.map((t) => <Text key={t.title} style={fonts.regular}>{t.title}: {t.done} of {t.total}</Text>)}
            <Text style={fonts.title}>This week</Text>
            <Text style={fonts.regular}>{view.plan ? `${view.plan.title}. ${view.plan.summary}` : 'No practice plan yet.'}</Text>
            {view.assigned.length > 0 && <Text style={fonts.small}>From their coach: {view.assigned.join(', ')}</Text>}
            <Text style={fonts.title}>Certificates</Text>
            {view.certificates.length === 0 ? <Text style={fonts.small}>None yet.</Text> : view.certificates.map((c) => <Text key={c} style={fonts.regular}>{c}</Text>)}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
