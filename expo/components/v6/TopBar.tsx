// The top bar of the SHIFTUP V6 app dashboard: an account pill on the left (avatar, the role being used, a chevron) that opens the
// "Account and roles" sheet, and the Lime Scores pill on the right. The sheet is where a person switches between their roles and
// reaches Profile, Qualifications, Payouts, Safeguarding and Sign out. Presentation only: roles, the Scores balance and sign-out
// come from the same hooks and routes the rest of the app already uses.

import { useCallback, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, type Profile, type Wallet } from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';
import { useRoles } from '../../hooks/useRoles';
import { useViewRole } from '../../hooks/useViewRole';
import { ROLE_NAME } from '../../lib/homeCards';
import { tabsFor } from '../../lib/roleTabs';
import type { PageRole } from '../../lib/rolePages';
import { C } from './colors';
import { display } from '../../constants/theme';

const ROLE_COLOUR: Record<PageRole, string> = { player: C.lime, coach: C.amber, parent: C.cream, admin: '#F87171' };
const ROLE_SUB: Record<PageRole, string> = { player: 'Training and analysis', coach: 'Students, reviews and sessions', parent: 'Your linked juniors', admin: 'Members, coaches and welfare' };
type Icon = keyof typeof Ionicons.glyphMap;
type Link = { label: string; sub: string; icon: Icon; color: string; tag?: string; go: () => void };

export function TopBar({ onOpenWeb }: { onOpenWeb?: (path: string, title: string) => void }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const { active } = useRoles();
  const { role, pages, setRole } = useViewRole(active);
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<{ profile: Profile; wallet: Wallet | null } | null>(null);
  useFocusEffect(useCallback(() => {
    api<{ profile: Profile; wallet: Wallet | null }>('/api/profile').then(setMe).catch(() => {});
  }, []));

  const colour = role ? ROLE_COLOUR[role] : C.lime;
  const name = me?.profile.display_name || me?.profile.full_name || '';
  const balance = (me?.wallet?.flexi_balance ?? 0) + (me?.wallet?.reward_balance ?? 0);
  const web = (path: string, title: string) => { setOpen(false); if (onOpenWeb) onOpenWeb(path, title); else router.push({ pathname: '/web', params: { path, title } } as never); };
  const go = (path: string) => { setOpen(false); router.push(path as never); };

  const pick = (r: PageRole) => {
    setRole(r);
    setOpen(false);
    const first = tabsFor(r)[0];
    if (first) router.navigate(`/(tabs)/${first.name}` as never);
  };
  const confirmSignOut = () => Alert.alert('Sign out', 'Are you sure?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => { setOpen(false); signOut(); } }]);

  const links: Link[] = [
    ...(role === 'coach' ? [
      { label: 'Payouts and Pricing', sub: 'Price sheets, marketplace fee and UK bank', icon: 'card-outline' as Icon, color: C.lime, go: () => web('/coach/payouts', 'Payouts & Pricing') },
      { label: 'Form Guide', sub: 'Every student, one view', icon: 'analytics-outline' as Icon, color: '#FFFFFF', go: () => go('/(tabs)/students') },
      { label: 'Qualifications and Enhanced DBS', sub: 'Your checks and certificates', icon: 'shield-checkmark-outline' as Icon, color: C.lime, go: () => web('/qualifications', 'Qualifications') },
    ] : []),
    { label: 'Profile', sub: 'Name, roles, privacy and account', icon: 'person-outline', color: '#FFFFFF', go: () => go('/(tabs)/profile') },
    { label: 'Scores wallet', sub: 'Balance, rewards and redemptions', icon: 'wallet-outline', color: '#FFFFFF', go: () => go('/launch-scores') },
    { label: 'Safeguarding', sub: 'Policies, consent and Report a Concern', icon: 'shield-outline', color: C.lime, go: () => go('/safeguarding') },
    { label: 'Sign out', sub: 'Shows the app sign-in screen', icon: 'log-out-outline', color: '#FFFFFF', go: confirmSignOut },
  ];

  return (
    <>
      <View style={s.bar}>
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Account and roles" accessibilityHint="Switch role, open your profile" style={s.pill}>
          <View style={[s.avatar, { backgroundColor: colour }]}><Text style={s.avatarText}>{(name || role || 'S').charAt(0).toUpperCase()}</Text></View>
          <Text style={s.pillText} numberOfLines={1}>{role === 'player' && name.trim() ? name.trim().split(/\s+/)[0] : role ? ROLE_NAME[role] : 'Account'}</Text>
          <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={() => router.push('/launch-scores' as never)} accessibilityRole="button" accessibilityLabel={`${balance.toLocaleString('en-GB')} Scores. Open your Scores wallet`} style={s.scores}>
          <Ionicons name="wallet-outline" size={16} color={C.ink} />
          <Text style={s.scoresText}>{balance.toLocaleString('en-GB')} Scores</Text>
        </Pressable>
      </View>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <SafeAreaView style={s.sheetWrap} edges={['bottom']} pointerEvents="box-none">
          <View style={s.sheet} accessibilityViewIsModal>
            <ScrollView contentContainerStyle={{ gap: 14 }} showsVerticalScrollIndicator={false}>
              <View style={s.sheetHead}>
                <Text style={s.sheetTitle} accessibilityRole="header">Account and roles</Text>
                <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Close" style={s.close}><Ionicons name="close" size={18} color="#FFFFFF" /></Pressable>
              </View>
              <Text style={s.kicker}>ACTIVE ROLES · ONE ACCOUNT</Text>
              <View style={{ gap: 8 }}>
                {pages.map((r) => {
                  const on = r === role;
                  return (
                    <Pressable key={r} onPress={() => pick(r)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.role, { borderColor: on ? C.lime : C.line, backgroundColor: on ? 'rgba(198,255,26,0.08)' : C.ink }]}>
                      <View style={[s.dot, { backgroundColor: ROLE_COLOUR[r] }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={s.roleName}>{ROLE_NAME[r]}</Text>
                        <Text style={s.roleSub}>{ROLE_SUB[r]}</Text>
                      </View>
                      {on && <Ionicons name="checkmark" size={18} color={C.lime} />}
                    </Pressable>
                  );
                })}
              </View>
              <View style={s.links}>
                {links.map((l) => (
                  <Pressable key={l.label} onPress={l.go} accessibilityRole="button" style={s.link}>
                    <Ionicons name={l.icon} size={18} color={l.color} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.linkTitle}>{l.label}</Text>
                      <Text style={s.linkSub}>{l.sub}</Text>
                    </View>
                    {!!l.tag && <Text style={[s.linkTag, { color: l.color }]}>{l.tag}</Text>}
                  </Pressable>
                ))}
              </View>
              <Text style={s.foot}>One shared Scores wallet across every role on this account.</Text>
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10, backgroundColor: C.ink, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingLeft: 4, paddingRight: 14, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: C.card, maxWidth: '58%', flexShrink: 1 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '800', color: C.ink },
  pillText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', flexShrink: 1 },
  scores: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.lime, flexShrink: 0 },
  scoresText: { fontFamily: display.heavy, fontSize: 18, color: C.ink, fontVariant: ['tabular-nums'], letterSpacing: -0.2 },
  scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(6,10,24,0.66)' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '86%', backgroundColor: C.card, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderWidth: 0, borderColor: C.line, padding: 20 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontFamily: display.heavy, fontSize: 28, color: '#FFFFFF', letterSpacing: -0.2, textTransform: 'uppercase' },
  close: { width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontFamily: display.bold, fontSize: 14, letterSpacing: 0.8, color: 'rgba(255,255,255,0.75)' },
  role: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  roleName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  roleSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  links: { borderTopWidth: 1, borderTopColor: C.line },
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  linkTitle: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  linkSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  linkTag: { fontSize: 12, fontWeight: '700' },
  foot: { fontSize: 12, lineHeight: 18, color: 'rgba(255,255,255,0.72)' },
});
