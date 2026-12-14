// Career Innings on your own Player Card: add, change and remove seasons. The words (club, best bowling) go through the same
// two-step check as the website; if one is held nothing is saved and you are told why.

import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { api } from '../lib/api';
import { BLUE, type CareerSeason, type Posted } from '../lib/community';
import { Stopped } from './CommunityBits';
import { colors, fonts, radius, spacing } from '../constants/theme';

type Season = CareerSeason & { id: string };
type Draft = { id?: string; season: string; club: string; matches: string; runs: string; wickets: string; catches: string; stumpings: string; highestScore: string; bestBowling: string };
const blank = (): Draft => ({ season: String(new Date().getFullYear()), club: '', matches: '', runs: '', wickets: '', catches: '', stumpings: '', highestScore: '', bestBowling: '' });
const fromSeason = (s: Season): Draft => ({ id: s.id, season: String(s.season), club: s.club, matches: String(s.matches), runs: String(s.runs), wickets: String(s.wickets), catches: String(s.catches), stumpings: String(s.stumpings), highestScore: s.highestScore === null ? '' : String(s.highestScore), bestBowling: s.bestBowling ?? '' });

const FIELDS: Array<{ key: keyof Draft; label: string; numeric?: boolean; wide?: boolean; max?: number }> = [
  { key: 'season', label: 'Season (year)', numeric: true, max: 4 }, { key: 'club', label: 'Club', wide: true, max: 80 },
  { key: 'matches', label: 'Matches', numeric: true, max: 3 }, { key: 'runs', label: 'Runs', numeric: true, max: 5 }, { key: 'wickets', label: 'Wickets', numeric: true, max: 3 },
  { key: 'catches', label: 'Catches', numeric: true, max: 3 }, { key: 'stumpings', label: 'Stumpings', numeric: true, max: 3 },
  { key: 'highestScore', label: 'Highest score', numeric: true, max: 3 }, { key: 'bestBowling', label: 'Best bowling (3/24)', max: 7 },
];

export function SeasonsEditor({ onChanged }: { onChanged: () => void }) {
  const [seasons, setSeasons] = useState<Season[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tell, setTell] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setSeasons((await api<{ seasons: Season[] }>('/api/community/seasons')).seasons); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your seasons.'); setSeasons([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!draft || busy) return;
    setBusy(true); setTell(null); setError(null);
    try {
      const r = await api<Posted>('/api/community/seasons', { method: 'POST', body: draft });
      if (r.status === 'live') { setDraft(null); await load(); onChanged(); } else { setTell(r.tell ?? 'This was not saved.'); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save this season.'); }
    setBusy(false);
  };

  const remove = (s: Season) => Alert.alert('Remove this season?', `${s.season}, ${s.club}`, [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: async () => { try { await api('/api/community/seasons', { method: 'DELETE', body: { id: s.id } }); await load(); onChanged(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not remove it.'); } } },
  ]);

  return (
    <View style={styles.wrap}>
      {error && <Text style={[fonts.small, { color: colors.danger }]} accessibilityRole="alert">{error}</Text>}
      {!seasons && <ActivityIndicator size="large" color={BLUE} />}
      {!draft && seasons?.map((s) => (
        <View key={s.id} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.value}>{s.season} · {s.club}</Text>
            <Text style={fonts.small}>{s.matches} mat · {s.runs} runs · {s.wickets} wkts</Text>
          </View>
          <Pressable onPress={() => { setDraft(fromSeason(s)); setTell(null); }} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Edit ${s.season} ${s.club}`}><Text style={styles.link}>Edit</Text></Pressable>
          <Pressable onPress={() => remove(s)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${s.season} ${s.club}`}><Text style={[styles.link, { color: colors.danger }]}>Remove</Text></Pressable>
        </View>
      ))}
      {!draft && seasons && <Pressable onPress={() => { setDraft(blank()); setTell(null); }} style={styles.add} accessibilityRole="button"><Text style={styles.addText}>Add a season</Text></Pressable>}

      {draft && (
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.label}>{draft.id ? 'Change this season' : 'Add a season'}</Text>
          {FIELDS.map((f) => (
            <View key={f.key}>
              <Text style={fonts.small}>{f.label}</Text>
              <TextInput value={draft[f.key] ?? ''} onChangeText={(t) => setDraft({ ...draft, [f.key]: f.numeric ? t.replace(/[^0-9]/g, '') : t })} maxLength={f.max} keyboardType={f.numeric ? 'number-pad' : 'default'} autoCapitalize={f.wide ? 'words' : 'none'} placeholderTextColor={colors.textSubtle} style={styles.input} accessibilityLabel={f.label} />
            </View>
          ))}
          {tell && <Stopped tell={tell} onClose={() => setTell(null)} />}
          <View style={styles.buttons}>
            <Pressable onPress={() => { setDraft(null); setTell(null); }} style={[styles.btn, styles.ghost]} accessibilityRole="button"><Text style={styles.ghostText}>Cancel</Text></Pressable>
            <Pressable onPress={save} disabled={busy} style={[styles.btn, { backgroundColor: BLUE }]} accessibilityRole="button">{busy ? <ActivityIndicator color="#0A1024" /> : <Text style={styles.btnText}>Save season</Text>}</Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  value: { fontSize: 15, lineHeight: 22, color: colors.text },
  link: { fontSize: 14, fontWeight: '700', color: BLUE, paddingVertical: 6 },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, color: BLUE, textTransform: 'uppercase' },
  input: { color: colors.white, fontSize: 15, minHeight: 46, backgroundColor: colors.background, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10 },
  add: { alignSelf: 'flex-start', minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: BLUE, paddingHorizontal: 18, justifyContent: 'center' },
  addText: { color: BLUE, fontWeight: '700' },
  buttons: { flexDirection: 'row', gap: spacing.md },
  btn: { flex: 1, minHeight: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#0A1024', fontWeight: '800', fontSize: 16 },
  ghost: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  ghostText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
