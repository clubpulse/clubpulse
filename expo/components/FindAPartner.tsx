// Find a Partner: cricket people around you, one at a time. Say what you are looking for, then Partner up or
// Not now. Two yeses make a Partnership, and only then can you message each other. Juniors are
// shown other juniors, adults are shown adults. One view of the Partnerships screen.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { AVAILABILITY, BLUE, LOOKING_FOR, ROLES, SCOPES, STANDARDS, WITHIN, availabilityLabel, lookingLabel, standardLabel, type Availability, type LookingFor, type NearbyPerson, type RoleFilter, type Scope, type Standard } from '../lib/community';
import { Avatar, Chips, CommunityError } from './CommunityBits';
import { colors, display, fonts, radius, spacing } from '../constants/theme';

export function FindAPartner({ focus }: { focus?: 'coach' }) {
  const router = useRouter();
  const [scope, setScope] = useState<Scope>('miles');
  const [want, setWant] = useState<LookingFor | null>(focus === 'coach' ? 'coach' : null);
  const [role, setRole] = useState<RoleFilter | null>(focus === 'coach' ? 'coach' : null);
  const [more, setMore] = useState(false);
  const [standard, setStandard] = useState<Standard | null>(null);
  const [free, setFree] = useState<Availability | null>(null);
  const [within, setWithin] = useState<'5' | '10' | '25' | null>(null);
  const [openOnly, setOpenOnly] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [people, setPeople] = useState<NearbyPerson[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setPeople(null);
    try {
      const q = [`scope=${scope}`, want && `want=${want}`, role && `role=${role}`, standard && `standard=${standard}`, free && `availability=${free}`, within && `within=${within}`, openOnly && 'open=1'].filter(Boolean).join('&');
      const r = await api<{ people: NearbyPerson[]; notice: string | null }>(`/api/community/nearby?${q}`);
      setPeople(r.people); setNotice(r.notice); setError(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load people.'); setPeople([]); }
  }, [scope, want, role, standard, free, within, openOnly]);
  useEffect(() => { load(); }, [load]);

  const person = people?.[0];

  const answer = async (yes: boolean) => {
    if (!person || busy) return;
    setBusy(true); setNote(null);
    try {
      const r = await api<{ link: 'requested' | 'connected' | 'passed' }>('/api/community/connections', { method: 'POST', body: { userId: person.id, yes } });
      if (r.link === 'connected') setNote(`You and ${person.name} are now Partners. Find them in My Partnerships.`);
      else if (r.link === 'requested') setNote(`Sent. You will be Partners if ${person.name} says yes too.`);
      setPeople((list) => (list ?? []).slice(1));
    } catch (e) { setNote(e instanceof Error ? e.message : 'That did not work.'); }
    setBusy(false);
  };

  return (
    <View style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        {focus === 'coach' && <Text style={styles.note}>Coaches near you. Two yeses make a Partnership. You can message only after that.</Text>}
        {focus !== 'coach' && <Text style={fonts.small}>Looking for</Text>}
        {focus !== 'coach' && <Chips value={want} onChange={(k) => setWant(want === k ? null : k)} options={LOOKING_FOR} />}
        <Text style={fonts.small}>Where</Text>
        <Chips value={scope} onChange={setScope} options={SCOPES} />
        {focus !== 'coach' && <Text style={fonts.small}>Who</Text>}
        {focus !== 'coach' && <Chips value={role} onChange={(k) => setRole(role === k ? null : k)} options={ROLES} />}
        {(focus !== 'coach' || more) && <Text style={fonts.small}>Standard</Text>}
        {(focus !== 'coach' || more) && <Chips value={standard} onChange={(k) => setStandard(standard === k ? null : k)} options={STANDARDS} />}
        {(focus !== 'coach' || more) && <Text style={fonts.small}>Free</Text>}
        {(focus !== 'coach' || more) && <Chips value={free} onChange={(k) => setFree(free === k ? null : k)} options={AVAILABILITY} />}
        {(focus !== 'coach' || more) && <Text style={fonts.small}>Within</Text>}
        {(focus !== 'coach' || more) && <Chips value={within} onChange={(k) => setWithin(within === k ? null : k)} options={WITHIN} />}
        {(focus !== 'coach' || more) && <Text style={fonts.small}>Club</Text>}
        {(focus !== 'coach' || more) && <Chips value={openOnly ? 'open' : null} onChange={() => setOpenOnly(!openOnly)} options={[{ key: 'open', label: 'Open to a new club' }]} />}
        {focus === 'coach' && <Pressable onPress={() => setMore((v) => !v)} accessibilityRole="button"><Text style={styles.link}>{more ? 'Fewer filters' : 'More filters'}</Text></Pressable>}
        {notice && <Text style={styles.note}>{notice}</Text>}
        <Pressable onPress={() => router.push('/community/clubs-nearby')} accessibilityRole="button"><Text style={styles.link}>See clubs near you</Text></Pressable>

        {note && <Text style={styles.note} accessibilityRole="alert">{note}</Text>}
        {error && <CommunityError message={error} onSaved={load} />}
        {!people && <ActivityIndicator size="large" color={BLUE} style={{ marginTop: spacing.xl }} />}

        {people && !person && (
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={40} color={BLUE} />
            <Text style={styles.emptyTitle}>That is everyone for now</Text>
            <Text style={[fonts.small, { textAlign: 'center' }]}>Try a wider area, or fill in your Player Card so others can find you.</Text>
            <Pressable onPress={() => router.push('/community/profile')} accessibilityRole="button" style={styles.ghost}><Text style={styles.ghostText}>Open My Player Card</Text></Pressable>
          </View>
        )}

        {person && (
          <>
            <View style={styles.card}>
              <View style={styles.photo}><Avatar name={person.name} size={120} tint="#E4FF8F" /></View>
              <Text style={styles.name}>{person.name}</Text>
              <Text style={fonts.small}>{[person.roles.map((r) => r[0].toUpperCase() + r.slice(1)).join(' and '), person.club, person.distance].filter(Boolean).join(' · ')}</Text>
              {!!person.headline && <Text style={styles.headline}>{person.headline}</Text>}
              <View style={styles.tags}>
                {person.openToClub && <View style={[styles.tag, { backgroundColor: BLUE }]}><Text style={[styles.tagText, { color: '#0A1024' }]}>Open to a new club</Text></View>}
                {person.standard && <View style={styles.tag}><Text style={styles.tagText}>{standardLabel(person.standard)}</Text></View>}
                {person.lookingFor.map((k) => <View key={k} style={styles.tag}><Text style={styles.tagText}>{lookingLabel(k)}</Text></View>)}
                {person.availability.map((k) => <View key={k} style={styles.tag}><Text style={styles.tagText}>{availabilityLabel(k)}</Text></View>)}
              </View>
              <Pressable onPress={() => router.push({ pathname: '/community/profile', params: { id: person.id } })} accessibilityRole="button"><Text style={styles.link}>See full profile</Text></Pressable>
            </View>
            <View style={styles.buttons}>
              <Pressable onPress={() => answer(false)} disabled={busy} accessibilityRole="button" style={[styles.btn, styles.btnGhost]}>
                <Ionicons name="close" size={20} color={colors.white} /><Text style={styles.btnGhostText}>Not now</Text>
              </Pressable>
              <Pressable onPress={() => answer(true)} disabled={busy} accessibilityRole="button" style={[styles.btn, { backgroundColor: BLUE }]}>
                <Ionicons name="checkmark" size={20} color="#0A1024" /><Text style={styles.btnText}>Partner up</Text>
              </Pressable>
            </View>
            <Text style={[fonts.small, { textAlign: 'center' }]}>Distance is rough and club to club. Nobody sees where you are.</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  note: { fontSize: 14, lineHeight: 20, color: colors.white, backgroundColor: 'rgba(198,255,26,0.14)', borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(198,255,26,0.4)', padding: spacing.md },
  card: { backgroundColor: colors.navyLight, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.sm },
  photo: { height: 200, borderRadius: radius.lg, backgroundColor: '#1A2410', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  name: { fontFamily: display.heavy, fontSize: 24, color: colors.white },
  headline: { fontSize: 15, lineHeight: 22, color: colors.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.08)' },
  tagText: { fontSize: 13, fontWeight: '600', color: colors.text },
  link: { fontSize: 14, fontWeight: '600', color: BLUE, paddingVertical: 6 },
  buttons: { flexDirection: 'row', gap: spacing.md },
  btn: { flex: 1, minHeight: 52, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { color: '#0A1024', fontWeight: '800', fontSize: 16 },
  btnGhost: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  btnGhostText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl },
  emptyTitle: { fontFamily: display.heavy, fontSize: 20, color: colors.white },
  ghost: { marginTop: spacing.sm, borderWidth: 1, borderColor: BLUE, borderRadius: radius.pill, paddingHorizontal: 20, minHeight: 44, justifyContent: 'center' },
  ghostText: { color: BLUE, fontWeight: '700' },
});
