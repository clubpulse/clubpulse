import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ApiError } from '../lib/api';
import { colors, fonts, radius, spacing } from '../constants/theme';
import { CoachIqAssign, CoachPlanBuilder, PlansToVerify, type BuilderPlayer, type BuilderSquad, type ReviewPlan } from '../components/CoachPlanTools';

type Desk = {
  players: Array<{ id: string; name: string }>;
  lessons: Array<{ id: string; title: string }>;
  pathways: Array<{ key: string; title: string; steps: Array<{ tier: string; label: string }> }>;
  squads: BuilderSquad[];
  buildPlayers?: BuilderPlayer[];
  reviews?: ReviewPlan[];
};

export default function CoachScreen() {
  const [desk, setDesk] = useState<Desk | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [player, setPlayer] = useState(0);
  const [lesson, setLesson] = useState(0);
  const [note, setNote] = useState('');
  const [focus, setFocus] = useState('');
  const [squadName, setSquadName] = useState('');
  const [squadIds, setSquadIds] = useState<string[]>([]);

  const reload = () => api<Desk>('/api/academy/coach').then((d) => setDesk(d)).catch((e) => setError(e instanceof ApiError ? e.message : 'Coach desk is not available.'));
  useEffect(() => {
    reload();
  }, []);

  const playerId = desk?.players[player]?.id;
  const lessonId = desk?.lessons[lesson]?.id;

  async function send(body: object, done: string) {
    setError(null); setNotice(null);
    try { await api('/api/academy/coach', { method: 'POST', body }); setNotice(done); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save that.'); }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <Text style={fonts.heading}>Coach desk</Text>
        <Text style={fonts.small}>Pick a player, then do one thing.</Text>
        {error && <Text style={{ color: colors.danger }}>{error}</Text>}
        {notice && <Text style={{ color: colors.success }}>{notice}</Text>}
        {desk && (
          <>
            <PlansToVerify items={desk.reviews ?? []} onChanged={reload} />
            <CoachPlanBuilder players={desk.buildPlayers ?? []} squads={desk.squads} onDone={reload} />
            <CoachIqAssign players={desk.buildPlayers ?? []} />
            <Text style={fonts.title}>{desk.players[player]?.name ?? 'No players yet'}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => setPlayer((n) => Math.max(0, n - 1))} style={styles.btn}><Text style={styles.btnText}>Previous</Text></Pressable>
              <Pressable onPress={() => setPlayer((n) => Math.min(desk.players.length - 1, n + 1))} style={styles.btn}><Text style={styles.btnText}>Next player</Text></Pressable>
            </View>
            <Text style={fonts.regular}>{desk.lessons[lesson]?.title}</Text>
            <Pressable onPress={() => setLesson((n) => (n + 1) % Math.max(1, desk.lessons.length))}><Text style={{ color: colors.brandSky }}>Next lesson</Text></Pressable>
            <Pressable style={styles.gold} onPress={() => playerId && lessonId && send({ action: 'assign', kind: 'lesson', playerId, lessonId }, 'Lesson assigned.')}><Text style={styles.goldText}>Assign this lesson</Text></Pressable>
            <Pressable style={styles.gold} onPress={() => playerId && send({ action: 'assign', kind: 'plan', playerId }, 'Plan sent.')}><Text style={styles.goldText}>Send your plan</Text></Pressable>
            <TextInput value={note} onChangeText={setNote} placeholder="Short note" placeholderTextColor={colors.textSubtle} style={styles.input} />
            <TextInput value={focus} onChangeText={setFocus} placeholder="One focus" placeholderTextColor={colors.textSubtle} style={styles.input} />
            <Pressable style={styles.gold} onPress={() => playerId && lessonId && send({ action: 'feedback', playerId, lessonId, note, focus }, 'Note saved.')}><Text style={styles.goldText}>Save note</Text></Pressable>
            {desk.pathways.map((p) => (
              <View key={p.key}>
                <Text style={fonts.title}>{p.title}</Text>
                {p.steps.map((s) => (
                  <View key={s.tier} style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
                    <Text style={fonts.regular}>{s.label}</Text>
                    <Pressable onPress={() => playerId && send({ action: 'mark', playerId, pathway: p.key, tier: s.tier, status: 'learning' }, `${p.title} ${s.label} marked learning.`)}><Text style={{ color: colors.brandSky }}>Learning</Text></Pressable>
                    <Pressable onPress={() => playerId && send({ action: 'mark', playerId, pathway: p.key, tier: s.tier, status: 'secure' }, `${p.title} ${s.label} marked secure.`)}><Text style={{ color: colors.gold }}>Secure</Text></Pressable>
                  </View>
                ))}
              </View>
            ))}
            <Text style={fonts.title}>Squad</Text>
            <Text style={fonts.small}>Yours: {desk.squads.map((s) => s.name).join(', ') || 'none yet'}.</Text>
            <TextInput value={squadName} onChangeText={setSquadName} placeholder="Squad name" placeholderTextColor={colors.textSubtle} style={styles.input} />
            <Pressable onPress={() => playerId && setSquadIds((ids) => ids.includes(playerId) ? ids : [...ids, playerId])}><Text style={{ color: colors.brandSky }}>Add {desk.players[player]?.name ?? 'this player'}</Text></Pressable>
            <Text style={fonts.small}>{squadIds.length} player{squadIds.length === 1 ? '' : 's'} in the new squad.</Text>
            <Pressable style={styles.gold} onPress={async () => { await send({ action: 'squad', name: squadName, playerIds: squadIds }, 'Squad saved.'); const again = await api<Desk>('/api/academy/coach'); setDesk(again); }}><Text style={styles.goldText}>Save squad</Text></Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = {
  btn: { borderWidth: 1, borderColor: colors.navyBorder, borderRadius: radius.md, padding: 10 },
  btnText: { color: colors.text, fontWeight: '700' as const },
  gold: { backgroundColor: colors.gold, borderRadius: radius.md, padding: 12, alignItems: 'center' as const },
  goldText: { color: colors.background, fontWeight: '800' as const },
  input: { borderWidth: 1, borderColor: colors.navyBorder, borderRadius: radius.md, color: colors.text, padding: 10 },
};
