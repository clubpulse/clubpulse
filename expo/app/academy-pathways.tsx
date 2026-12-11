import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../lib/api';
import type { Academy } from '../lib/academy';
import { colors, fonts, spacing } from '../constants/theme';

export default function PathwaysScreen() {
  const router = useRouter();
  const [data, setData] = useState<Academy | null>(null);
  const load = useCallback(async () => { try { setData(await api<Academy>('/api/academy')); } catch { setData(null); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <Text style={fonts.heading}>Skill pathways</Text>
        <Text style={fonts.small}>Three steps each. A coach marks a step as learning or secure.</Text>
        {(data?.pathways ?? []).map((p) => (
          <Pressable key={p.key} onPress={() => router.push({ pathname: '/academy-pathway', params: { key: p.key } })}>
            <Text style={fonts.title}>{p.title}</Text>
            <Text style={fonts.small}>{p.secure ? 'Complete' : p.currentLabel}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
