// Parent: each linked child's consent (Pause, Withdraw, Resume) and Report a concern. A pause or withdrawal takes
// effect at once on the child's account; resuming starts it again.

import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import type { Child } from '../components/HomeCards';
import { colors, fonts, radius, spacing } from '../constants/theme';

type Choice = 'pause' | 'withdraw' | 'resume';

export default function ParentControls() {
  const router = useRouter();
  const [kids, setKids] = useState<Child[] | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => { api<{ children?: Child[] }>('/api/home/cards?role=parent').then((r) => setKids(r.children ?? [])).catch((e) => { setKids([]); setNote(e instanceof Error ? e.message : 'Could not load.'); }); }, []);

  const send = async (child: Child, action: Choice) => {
    try {
      const res = await api<{ state: string }>('/api/home/consent', { method: 'POST', body: { child: child.id, action } });
      setNote(`${child.name}: ${res.state === 'active' ? 'active again' : res.state}.`);
    } catch (e) { setNote(e instanceof Error ? e.message : 'Could not save that.'); }
  };
  const ask = (child: Child, action: Choice) => {
    if (action === 'resume') return send(child, action);
    Alert.alert(action === 'pause' ? `Pause ${child.name}?` : `Withdraw consent for ${child.name}?`,
      action === 'pause' ? 'Their account stops until you resume it.' : 'Their account stops. You can give consent again later.',
      [{ text: 'Cancel', style: 'cancel' }, { text: action === 'pause' ? 'Pause' : 'Withdraw', style: 'destructive', onPress: () => send(child, action) }]);
  };

  return (
    <Screen title="Consent and safety" intro="You decide what your child can use. Changes apply straight away.">
      {kids?.map((k) => (
        <GlowCard key={k.id} tint="#34D399">
          <Text style={fonts.title}>{k.name}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md }}>
            {(['pause', 'withdraw', 'resume'] as Choice[]).map((a) => (
              <Pressable key={a} onPress={() => ask(k, a)} accessibilityRole="button" style={{ borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }}>
                <Text style={{ color: colors.white, fontWeight: '700', textTransform: 'capitalize' }}>{a}</Text>
              </Pressable>
            ))}
          </View>
        </GlowCard>
      ))}
      {kids?.length === 0 && <Text style={fonts.small}>No children linked yet.</Text>}
      {!!note && <Text style={fonts.small} accessibilityLiveRegion="polite">{note}</Text>}
      <Pressable onPress={() => router.push('/report-concern' as never)} accessibilityRole="button"><Text style={{ color: colors.white, fontWeight: '700', marginTop: spacing.md }}>Report a concern  ›</Text></Pressable>
    </Screen>
  );
}
