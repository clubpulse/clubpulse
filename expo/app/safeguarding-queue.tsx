// Club admin: the safeguarding queue. Open concerns in your clubs; move each one along.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import { colors, fonts, radius, spacing } from '../constants/theme';

type Incident = { id: string; category: string; severity: string; status: string; description: string; created_at: string };
const LABEL: Record<string, string> = { welfare_concern: 'Welfare', bullying: 'Bullying', discrimination: 'Discrimination', code_of_conduct: 'Behaviour', injury: 'Injury', other: 'Other' };
const NEXT: Array<[string, string]> = [['under_review', 'Under review'], ['escalated', 'Escalate'], ['resolved', 'Resolved'], ['closed', 'Close']];

export default function SafeguardingQueue() {
  const [items, setItems] = useState<Incident[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setItems((await api<{ incidents: Incident[] }>('/api/safeguarding/queue')).incidents); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Could not load the queue.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const move = async (id: string, status: string) => {
    try { await api('/api/safeguarding/queue', { method: 'PATCH', body: { id, status } }); await load(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save that.'); }
  };

  return (
    <Screen title="Safeguarding queue" intro="Concerns sent by parents, coaches and members. Only club admins see this." onRefresh={load}>
      {!items && !error && <ActivityIndicator size="large" color={colors.white} />}
      {!!error && <Text style={fonts.small}>{error}</Text>}
      {items?.length === 0 && <Text style={fonts.small}>Nothing open. New concerns appear here.</Text>}
      {items?.map((i) => (
        <GlowCard key={i.id} tint={i.severity === 'medium' || i.severity === 'high' || i.severity === 'critical' ? '#F87171' : '#F59E0B'}>
          <Text style={fonts.title}>{LABEL[i.category] ?? i.category} · {i.status.replace('_', ' ')}</Text>
          <Text style={[fonts.small, { marginTop: 4 }]}>{i.created_at.slice(0, 10)} · {i.severity}</Text>
          <Text style={[fonts.regular, { marginTop: spacing.sm, lineHeight: 21 }]}>{i.description}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md }}>
            {NEXT.filter(([s]) => s !== i.status).map(([s, label]) => (
              <Pressable key={s} onPress={() => move(i.id, s)} accessibilityRole="button" style={{ borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }}>
                <Text style={{ color: colors.white, fontWeight: '700' }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </GlowCard>
      ))}
    </Screen>
  );
}
