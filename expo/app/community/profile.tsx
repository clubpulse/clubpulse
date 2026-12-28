// Player Card: one profile for the Community and the Cricket CV, with Career Innings. Your own can be edited;
// anyone else's shows Partner up, or Message once you are Partners.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { StateNotice } from '../../components/StateNotice';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../lib/api';
import { AVAILABILITY, BLUE, LOOKING_FOR, STANDARDS, availabilityLabel, lookingLabel, standardLabel, BATTING_OPTIONS, BOWLING_OPTIONS, ROLE_OPTIONS, optionLabel, type Availability, type LookingFor, type Posted, type Profile, type Standard } from '../../lib/community';
import { Avatar, Stopped, safetyMenu, CommunityError } from '../../components/CommunityBits';
import { SeasonsEditor } from '../../components/SeasonsEditor';
import { colors, display, fonts, radius, spacing } from '../../constants/theme';

export default function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [headline, setHeadline] = useState('');
  const [about, setAbout] = useState('');
  const [looking, setLooking] = useState<LookingFor[]>([]);
  const [openToClub, setOpenToClub] = useState(false);
  const [standard, setStandard] = useState<Standard | null>(null);
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [batting, setBatting] = useState<string | null>(null);
  const [bowling, setBowling] = useState<string | null>(null);
  const [clubs, setClubs] = useState('');
  const [tell, setTell] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const p = await api<Profile>(`/api/community/profile${id ? `?id=${id}` : ''}`);
      setProfile(p); setHeadline(p.headline); setAbout(p.about); setLooking(p.lookingFor); setOpenToClub(p.openToClub); setStandard(p.standard); setAvailability(p.availability); setRole(p.primaryRole); setBatting(p.battingStyle); setBowling(p.bowlingStyle); setClubs(p.clubsPlayedFor); setError(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load this profile.'); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setBusy(true); setTell(null);
    try {
      const r = await api<Posted>('/api/community/profile', { method: 'PUT', body: { headline, about, lookingFor: looking, openToClub, standard, availability, primaryRole: role, battingStyle: batting, bowlingStyle: bowling, clubsPlayedFor: clubs } });
      if (r.status === 'live') { setEditing(false); await load(); } else { setTell(r.tell ?? 'This was not saved.'); }
    } catch (e) { setTell(e instanceof Error ? e.message : 'Could not save.'); }
    setBusy(false);
  };

  const connect = async () => {
    if (!profile) return;
    setBusy(true); setNote(null);
    try { await api('/api/community/connections', { method: 'POST', body: { userId: profile.id, yes: true } }); await load(); }
    catch (e) { setNote(e instanceof Error ? e.message : 'That did not work.'); }
    setBusy(false);
  };

  if (error) return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={{ padding: spacing.lg }}><CommunityError message={error} onSaved={load} /></ScrollView></SafeAreaView>;
  if (!profile) return <SafeAreaView style={styles.safe}><StateNotice kind="loading" title="Loading the profile" /></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.row}>
            <Avatar name={profile.name} size={72} tint="#22C55E" />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{profile.name}</Text>
              <Text style={fonts.small}>{[profile.roles.map((r) => r[0].toUpperCase() + r.slice(1)).join(' and '), profile.club].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
          {!editing && (
            <View style={styles.tags}>
              {profile.openToClub && <View style={[styles.tag, { backgroundColor: BLUE }]}><Text style={[styles.tagText, { color: '#0A1024' }]}>Open to a new club</Text></View>}
              {profile.standard && <View style={styles.tag}><Text style={styles.tagText}>{standardLabel(profile.standard)}</Text></View>}
              {profile.lookingFor.map((k) => <View key={k} style={styles.tag}><Text style={styles.tagText}>{lookingLabel(k)}</Text></View>)}
              {profile.availability.map((k) => <View key={k} style={styles.tag}><Text style={styles.tagText}>{availabilityLabel(k)}</Text></View>)}
              <View style={styles.tag}><Text style={styles.tagText}>{profile.connections} {profile.connections === 1 ? 'Partnership' : 'Partnerships'}</Text></View>
            </View>
          )}
        </View>

        {!editing && (
          <View style={styles.card}>
            <Text style={styles.label}>Plays as</Text>
            <Text style={styles.value}>{profile.headline || (profile.mine ? 'Add what you play: batter, bowler, keeper.' : 'Not filled in yet.')}</Text>
            <Text style={[styles.label, { marginTop: spacing.md }]}>About</Text>
            <Text style={styles.value}>{profile.about || (profile.mine ? 'Add a line about your cricket.' : 'Not filled in yet.')}</Text>
            {!!(profile.primaryRole || profile.battingStyle || profile.bowlingStyle) && (
              <>
                <Text style={[styles.label, { marginTop: spacing.md }]}>Role and style</Text>
                <Text style={styles.value}>{[optionLabel(ROLE_OPTIONS, profile.primaryRole), optionLabel(BATTING_OPTIONS, profile.battingStyle), optionLabel(BOWLING_OPTIONS, profile.bowlingStyle)].filter(Boolean).join(' · ')}</Text>
              </>
            )}
          </View>
        )}

        {!editing && !profile.mine && (!!profile.clubsPlayedFor || profile.careerInnings.length > 0) && (
          <View style={styles.card} accessibilityLabel="Career Innings">
            <Text style={styles.label} accessibilityRole="header">Career Innings</Text>
            {!!profile.clubsPlayedFor && <Text style={styles.value}>Clubs played for: {profile.clubsPlayedFor}</Text>}
            {profile.careerInnings.map((s) => (
              <View key={`${s.season}-${s.club}`} style={[styles.row, { justifyContent: 'space-between' }]}>
                <View style={{ flex: 1 }}><Text style={styles.value}>{s.season} · {s.club}</Text></View>
                <Text style={fonts.small}>{s.matches} mat · {s.runs} runs · {s.wickets} wkts</Text>
              </View>
            ))}
          </View>
        )}

        {!editing && profile.mine && (
          <View style={styles.card} accessibilityLabel="Career Innings">
            <Text style={styles.label} accessibilityRole="header">Career Innings</Text>
            <Text style={styles.value}>{profile.clubsPlayedFor ? `Clubs played for: ${profile.clubsPlayedFor}` : 'Add the clubs you have played for under Edit my Player Card.'}</Text>
            <SeasonsEditor onChanged={load} />
          </View>
        )}

        {editing && (
          <View style={styles.card}>
            <Text style={styles.label}>Plays as</Text>
            <TextInput value={headline} onChangeText={setHeadline} maxLength={80} placeholder="Top-order bat, off spin" placeholderTextColor={colors.textSubtle} style={styles.input} accessibilityLabel="Plays as" />
            <Text style={styles.label}>About</Text>
            <TextInput value={about} onChangeText={setAbout} maxLength={400} multiline placeholder="Sunday cricket, happy to help with juniors" placeholderTextColor={colors.textSubtle} style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]} accessibilityLabel="About" />
            <Text style={styles.label}>Role</Text>
            <View style={styles.tags}>
              {ROLE_OPTIONS.map((o) => (
                <Pressable key={o.key} onPress={() => setRole(role === o.key ? null : o.key)} accessibilityRole="radio" accessibilityState={{ selected: role === o.key }} style={[styles.tag, styles.pick, role === o.key && { backgroundColor: BLUE }]}>
                  <Text style={[styles.tagText, role === o.key && { color: '#0A1024' }]}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Batting</Text>
            <View style={styles.tags}>
              {BATTING_OPTIONS.map((o) => (
                <Pressable key={o.key} onPress={() => setBatting(batting === o.key ? null : o.key)} accessibilityRole="radio" accessibilityState={{ selected: batting === o.key }} style={[styles.tag, styles.pick, batting === o.key && { backgroundColor: BLUE }]}>
                  <Text style={[styles.tagText, batting === o.key && { color: '#0A1024' }]}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Bowling</Text>
            <View style={styles.tags}>
              {BOWLING_OPTIONS.map((o) => (
                <Pressable key={o.key} onPress={() => setBowling(bowling === o.key ? null : o.key)} accessibilityRole="radio" accessibilityState={{ selected: bowling === o.key }} style={[styles.tag, styles.pick, bowling === o.key && { backgroundColor: BLUE }]}>
                  <Text style={[styles.tagText, bowling === o.key && { color: '#0A1024' }]}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>Clubs played for</Text>
            <TextInput value={clubs} onChangeText={setClubs} maxLength={200} placeholder="Riverside CC, Hilltop CC" placeholderTextColor={colors.textSubtle} style={styles.input} accessibilityLabel="Clubs played for" />
            <Text style={styles.label}>Looking for</Text>
            <View style={styles.tags}>
              {LOOKING_FOR.map((o) => {
                const on = looking.includes(o.key);
                return (
                  <Pressable key={o.key} onPress={() => setLooking(on ? looking.filter((k) => k !== o.key) : [...looking, o.key])} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                    style={[styles.tag, styles.pick, on && { backgroundColor: BLUE }]}>
                    <Text style={[styles.tagText, on && { color: '#0A1024' }]}>{o.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={fonts.small}>Standard</Text>
            <View style={styles.row}>
              {STANDARDS.map((o) => (
                <Pressable key={o.key} onPress={() => setStandard(standard === o.key ? null : o.key)} accessibilityRole="radio" accessibilityState={{ selected: standard === o.key }} style={[styles.tag, styles.pick, standard === o.key && { backgroundColor: BLUE }]}>
                  <Text style={[styles.tagText, standard === o.key && { color: '#0A1024' }]}>{o.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={fonts.small}>When you can play</Text>
            <View style={styles.row}>
              {AVAILABILITY.map((o) => {
                const on = availability.includes(o.key);
                return (
                  <Pressable key={o.key} onPress={() => setAvailability(on ? availability.filter((k) => k !== o.key) : [...availability, o.key])} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[styles.tag, styles.pick, on && { backgroundColor: BLUE }]}>
                    <Text style={[styles.tagText, on && { color: '#0A1024' }]}>{o.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <View style={{ flex: 1 }}><Text style={styles.value}>Open to a new club</Text><Text style={fonts.small}>Everyone can see this, including your own club.</Text></View>
              <Switch value={openToClub} onValueChange={setOpenToClub} trackColor={{ true: BLUE }} accessibilityLabel="Open to a new club" />
            </View>
            {tell && <Stopped tell={tell} onClose={() => setTell(null)} />}
          </View>
        )}

        {note && <Text style={[fonts.small, { color: colors.gold }]} accessibilityRole="alert">{note}</Text>}

        {profile.mine ? (
          editing ? (
            <View style={styles.row}>
              <Pressable onPress={() => { setEditing(false); setTell(null); }} style={[styles.btn, styles.btnGhost]} accessibilityRole="button"><Text style={styles.btnGhostText}>Cancel</Text></Pressable>
              <Pressable onPress={save} disabled={busy} style={[styles.btn, { backgroundColor: BLUE }]} accessibilityRole="button">{busy ? <ActivityIndicator color="#0A1024" /> : <Text style={styles.btnText}>Save</Text>}</Pressable>
            </View>
          ) : (
            <Pressable onPress={() => setEditing(true)} style={[styles.btn, { backgroundColor: BLUE, flex: 0 }]} accessibilityRole="button"><Text style={styles.btnText}>Edit my Player Card</Text></Pressable>
          )
        ) : (
          <>
            {profile.link === 'connected' && profile.connectionId && (
              <Pressable onPress={() => router.push({ pathname: '/community/chat/[id]', params: { id: profile.connectionId! } })} style={[styles.btn, { backgroundColor: BLUE, flex: 0 }]} accessibilityRole="button"><Text style={styles.btnText}>Message</Text></Pressable>
            )}
            {(profile.link === 'none' || profile.link === 'incoming') && (
              <Pressable onPress={connect} disabled={busy} style={[styles.btn, { backgroundColor: BLUE, flex: 0 }]} accessibilityRole="button"><Text style={styles.btnText}>{profile.link === 'incoming' ? 'Accept and partner up' : 'Partner up'}</Text></Pressable>
            )}
            {profile.link === 'requested' && <Text style={[fonts.small, { textAlign: 'center' }]}>Request sent. You will be Partners if they say yes too.</Text>}
            <Pressable onPress={() => safetyMenu('profile', profile.id, profile, () => router.back())} style={[styles.btn, styles.btnGhost, { flex: 0 }]} accessibilityRole="button"><Text style={styles.btnGhostText}>Report or block</Text></Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.navyLight, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { fontFamily: display.heavy, fontSize: 22, color: colors.white },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.08)' },
  pick: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  tagText: { fontSize: 13, fontWeight: '600', color: colors.text },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, color: BLUE, textTransform: 'uppercase' },
  value: { fontSize: 15, lineHeight: 22, color: colors.text },
  input: { color: colors.white, fontSize: 15, lineHeight: 21, minHeight: 46, backgroundColor: colors.background, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10 },
  btn: { flex: 1, minHeight: 50, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#0A1024', fontWeight: '800', fontSize: 16 },
  btnGhost: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  btnGhostText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
