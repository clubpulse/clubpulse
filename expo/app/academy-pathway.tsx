import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../lib/api';
import type { Academy } from '../lib/academy';
import { colors, fonts, spacing } from '../constants/theme';

export default function PathwayScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const router = useRouter();
  const [data, setData] = useState<Academy | null>(null);
  const load = useCallback(async () => { try { setData(await api<Academy>('/api/academy')); } catch { setData(null); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const pathway = data?.pathways?.find((p) => p.key === key);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <Text style={fonts.heading}>{pathway?.title ?? 'Pathway'}</Text>
        {pathway?.secure && <Text style={fonts.regular}>Every step is secure.</Text>}
        {pathway?.steps.map((step) => (
          <View key={step.tier}>
            <Text style={fonts.title}>{step.tierLabel} · {step.status === 'secure' ? 'Secure' : step.status === 'learning' ? 'Learning' : 'Not marked'}</Text>
            <Pressable onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: step.lessonId } })}>
              <Text style={{ color: colors.brandSky, fontWeight: '700', marginTop: 4 }}>{step.lessonTitle}</Text>
            </Pressable>
            <Text style={[fonts.small, { marginTop: 4 }]}>{step.drill}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
