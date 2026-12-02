// Coach: My students. Each student with their latest mark and fix; a coach waiting for a valid DBS check has limited
// access and cannot work with under-18s yet.

import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { COACH_CHAT_ENABLED } from '../constants/features';
import { colors, fonts, spacing } from '../constants/theme';

type Student = { id: string; name: string; junior: boolean; sessions: number; lastSession: string; mark: number | null; fix: string | null; blocked: boolean };

export default function MyStudents() {
  const router = useRouter();
  const [data, setData] = useState<{ access: 'full' | 'limited'; students: Student[] } | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setData(await api('/api/coach/students')); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your students.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <Screen title="My students" onRefresh={load}>
      {data?.access === 'limited' && (
        <GlowCard tint="#F59E0B">
          <Text style={fonts.title}>Limited access</Text>
          <Text style={[fonts.small, { marginTop: 4, lineHeight: 19 }]}>Your DBS check is not verified yet, so you cannot work with under-18s. Your club admin can verify it.</Text>
        </GlowCard>
      )}
      {!data && !error && <ActivityIndicator color={colors.white} />}
      {!!error && <Text style={fonts.small}>{error}</Text>}
      {data && data.students.length === 0 && <Text style={fonts.small}>No students yet. They appear here when someone books a session with you.</Text>}
      {data?.students.map((s) => (
        <GlowCard key={s.id} tint={s.blocked ? '#94A3B8' : '#34D399'} label={`${s.name}. ${s.sessions} sessions`}>
          <Text style={fonts.title}>{s.name}{s.junior ? '  · under 18' : ''}</Text>
          <Text style={[fonts.small, { marginTop: 4 }]}>{s.sessions} session{s.sessions === 1 ? '' : 's'} · last {s.lastSession.slice(0, 10)}</Text>
          {s.blocked ? <Text style={[fonts.small, { marginTop: spacing.sm }]}>Waiting for your DBS check.</Text> : (
            <>
              <Text style={[fonts.regular, { marginTop: spacing.sm }]}>{s.mark !== null ? `Latest mark ${s.mark}` : 'No clip analysed yet'}</Text>
              {!!s.fix && <Text style={[fonts.small, { marginTop: 4, lineHeight: 19 }]} numberOfLines={3}>{s.fix}</Text>}
              {COACH_CHAT_ENABLED && (
                <View style={{ marginTop: spacing.md }}>
                  <Pressable onPress={() => router.push({ pathname: '/coach-chat', params: { with: s.id, name: s.name } } as never)} accessibilityRole="button">
                    <Text style={{ color: colors.white, fontWeight: '700' }}>Message {s.name.split(' ')[0]}  ›</Text>
                  </Pressable>
                </View>
              )}
            </>
          )}
        </GlowCard>
      ))}
    </Screen>
  );
}
