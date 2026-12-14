// Club Pages: clubs near you as cards with their headline and nets notes. Follow from the card, or tap it for the Club Page.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { api } from '../../lib/api';
import { BLUE, SCOPES, WITHIN, type ClubCard, type Scope } from '../../lib/community';
import { Chips, CommunityError } from '../../components/CommunityBits';
import { colors, display, fonts, radius, spacing } from '../../constants/theme';

export default function ClubsNearbyScreen() {
  const router = useRouter();
  const [scope, setScope] = useState<Scope>('miles');
  const [within, setWithin] = useState<'5' | '10' | '25' | null>(null);
  const [clubs, setClubs] = useState<ClubCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setClubs(null);
    try { setClubs((await api<{ clubs: ClubCard[] }>(`/api/community/clubs?scope=${scope}${within ? `&within=${within}` : ''}`)).clubs); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load clubs.'); setClubs([]); }
  }, [scope, within]);
  useEffect(() => { load(); }, [load]);

  const follow = async (c: ClubCard) => {
    const next = !c.following;
    setClubs((list) => (list ?? []).map((x) => (x.id === c.id ? { ...x, following: next } : x)));
    try { await api('/api/community/follow', { method: 'POST', body: { subject: 'club', subjectId: c.id, on: next } }); }
    catch { load(); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={fonts.small}>Where</Text>
        <Chips value={scope} onChange={setScope} options={SCOPES} />
        <Text style={fonts.small}>Within</Text>
        <Chips value={within} onChange={(k) => setWithin(within === k ? null : k)} options={WITHIN} />
        {error && <CommunityError message={error} onSaved={load} />}
        {!clubs && <ActivityIndicator size="large" color={BLUE} style={{ marginTop: spacing.xl }} />}
        {clubs && clubs.length === 0 && !error && <Text style={[fonts.small, { textAlign: 'center', marginTop: spacing.xl }]}>No other clubs in this area yet. Try a wider one.</Text>}
        {clubs?.map((c) => (
          <Pressable key={c.id} onPress={() => router.push({ pathname: '/community/club-page', params: { id: c.id } })} style={styles.card} accessibilityRole="button" accessibilityLabel={`${c.name}. Open Club Page`}>
            <Text style={styles.name}>{c.name}</Text>
            <Text style={fonts.small}>{[c.county, c.league, c.distance].filter(Boolean).join(' · ')}</Text>
            {!!c.headline && <Text style={styles.body}>{c.headline}</Text>}
            {!!c.netsNotes && <Text style={fonts.small}>Nets: {c.netsNotes}</Text>}
            <Pressable onPress={() => follow(c)} accessibilityRole="button" accessibilityState={{ selected: c.following }} style={[styles.follow, c.following && styles.followOn]}>
              <Text style={[styles.followText, c.following && { color: colors.white }]}>{c.following ? 'Following' : 'Follow club'}</Text>
            </Pressable>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.navyLight, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.xs },
  name: { fontFamily: display.heavy, fontSize: 20, color: colors.white },
  follow: { alignSelf: 'flex-start', minHeight: 40, borderRadius: radius.pill, backgroundColor: BLUE, paddingHorizontal: 18, justifyContent: 'center', marginTop: spacing.sm },
  followOn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  followText: { color: '#0A1024', fontWeight: '800', fontSize: 14 },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
});
