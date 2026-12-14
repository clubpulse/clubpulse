// Club Page: a club's profile, its nets notes, and a Follow button. Following a club is the same as on the website.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../../lib/api';
import { CommunityError } from '../../components/CommunityBits';
import { BLUE, type ClubPage } from '../../lib/community';
import { colors, display, fonts, radius, spacing } from '../../constants/theme';

export default function ClubPageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [club, setClub] = useState<ClubPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setClub(await api<ClubPage>(`/api/community/clubs/${id}`)); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load this club.'); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const follow = async () => {
    if (!club || busy) return;
    setBusy(true);
    const next = !club.following;
    // Show it at once; put it back if the server says no
    setClub({ ...club, following: next, followers: club.followers + (next ? 1 : -1) });
    try { await api('/api/community/follow', { method: 'POST', body: { subject: 'club', subjectId: club.id, on: next } }); }
    catch { await load(); }
    setBusy(false);
  };

  if (error) return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={{ padding: spacing.lg }}><CommunityError message={error} onSaved={load} /></ScrollView></SafeAreaView>;
  if (!club) return <SafeAreaView style={styles.safe}><ActivityIndicator size="large" color={BLUE} style={{ marginTop: spacing.xxl }} /></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.name} accessibilityRole="header">{club.name}</Text>
          <Text style={fonts.small}>{[club.county, club.league, club.distance].filter(Boolean).join(' · ')}</Text>
          {!!club.headline && <Text style={styles.headline}>{club.headline}</Text>}
          <Text style={fonts.small}>{club.members} members · {club.followers} {club.followers === 1 ? 'follower' : 'followers'}</Text>
          <Pressable onPress={follow} disabled={busy} accessibilityRole="button" accessibilityState={{ selected: club.following }} style={[styles.btn, club.following ? styles.btnGhost : { backgroundColor: BLUE }]}>
            <Text style={club.following ? styles.btnGhostText : styles.btnText}>{club.following ? 'Following' : 'Follow club'}</Text>
          </Pressable>
        </View>
        {!!club.about && (
          <View style={styles.card}>
            <Text style={styles.label}>About</Text>
            <Text style={styles.value}>{club.about}</Text>
          </View>
        )}
        {!!club.netsNotes && (
          <View style={styles.card}>
            <Text style={styles.label}>Nets</Text>
            <Text style={styles.value}>{club.netsNotes}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.navyLight, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.sm },
  name: { fontFamily: display.heavy, fontSize: 24, color: colors.white },
  headline: { fontSize: 15, lineHeight: 22, color: colors.text },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, color: BLUE, textTransform: 'uppercase' },
  value: { fontSize: 15, lineHeight: 22, color: colors.text },
  btn: { minHeight: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  btnText: { color: '#0A1024', fontWeight: '800', fontSize: 16 },
  btnGhost: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  btnGhostText: { color: colors.white, fontWeight: '700', fontSize: 16 },
});
