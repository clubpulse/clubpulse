// Report a concern: a parent, coach or member tells the club's safeguarding lead. A parent can name one of their children.

import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { api } from '../lib/api';
import { Screen } from '../components/Screen';
import { GlowCard } from '../components/Magic';
import type { Child } from '../components/HomeCards';
import { colors, fonts, radius, spacing } from '../constants/theme';

const CATEGORIES: Array<[string, string]> = [
  ['welfare_concern', 'Welfare'], ['bullying', 'Bullying'], ['discrimination', 'Discrimination'],
  ['code_of_conduct', 'Behaviour'], ['injury', 'Injury'], ['other', 'Something else'],
];

export default function ReportConcern() {
  const [category, setCategory] = useState('welfare_concern');
  const [text, setText] = useState('');
  const [kids, setKids] = useState<Child[]>([]);
  const [child, setChild] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [note, setNote] = useState('');
  useEffect(() => { api<{ children?: Child[] }>('/api/home/cards?role=parent').then((r) => setKids(r.children ?? [])).catch(() => setKids([])); }, []);

  const send = async () => {
    setState('busy'); setNote('');
    try { await api('/api/safeguarding/report', { method: 'POST', body: { category, description: text, ...(child ? { child } : {}) } }); setState('sent'); }
    catch (e) { setState('idle'); setNote(e instanceof Error ? e.message : 'Could not send that.'); }
  };

  if (state === 'sent') {
    return <Screen title="Thank you"><GlowCard tint="#34D399"><Text style={fonts.title}>Your concern has gone to the safeguarding lead.</Text><Text style={[fonts.small, { marginTop: 6 }]}>If a child is in immediate danger, call 999.</Text></GlowCard></Screen>;
  }
  return (
    <Screen title="Report a concern" intro="This goes to your club's safeguarding lead. If a child is in immediate danger, call 999.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {CATEGORIES.map(([k, label]) => (
          <Pressable key={k} onPress={() => setCategory(k)} accessibilityRole="button" accessibilityState={{ selected: category === k }}
            style={{ borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: category === k ? '#F87171' : 'rgba(255,255,255,0.1)' }}>
            <Text style={{ fontWeight: '700', color: category === k ? '#0A1024' : colors.white }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {kids.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <Text style={[fonts.small, { width: '100%' }]}>About one of your children? (optional)</Text>
          {kids.map((k) => (
            <Pressable key={k.id} onPress={() => setChild(child === k.id ? null : k.id)} accessibilityRole="button" accessibilityState={{ selected: child === k.id }}
              style={{ borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: child === k.id ? colors.white : 'rgba(255,255,255,0.1)' }}>
              <Text style={{ fontWeight: '700', color: child === k.id ? '#0A1024' : colors.white }}>{k.name}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <TextInput value={text} onChangeText={setText} multiline maxLength={2000} placeholder="What happened?" placeholderTextColor="rgba(255,255,255,0.72)"
        style={{ minHeight: 140, color: colors.white, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: radius.md, padding: 12, textAlignVertical: 'top' }} />
      {!!note && <Text style={fonts.small} accessibilityLiveRegion="polite">{note}</Text>}
      <Pressable onPress={send} disabled={state === 'busy' || text.trim().length < 10} accessibilityRole="button"
        style={{ alignSelf: 'flex-start', backgroundColor: '#F87171', borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 12, opacity: state === 'busy' || text.trim().length < 10 ? 0.5 : 1 }}>
        <Text style={{ fontWeight: '800', color: '#0A1024' }}>{state === 'busy' ? 'Sending…' : 'Send to safeguarding lead'}</Text>
      </Pressable>
    </Screen>
  );
}
