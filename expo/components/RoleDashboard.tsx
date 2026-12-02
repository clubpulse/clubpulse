// One role's Home, as in the launch designs: a hero card in the role's colour with one button, four stat cards
// (the role's four cards), and one "Coming up" line. It is the top of Home, and also the screen at /role/<role>.
// Choosing between roles is on the Profile screen; the greeting and points sit in the top bar.

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { ROLE_PAGES, type PageRole, type Target } from '../lib/rolePages';
import { ROLE_NAME, cardTarget, type HomeCard } from '../lib/homeCards';
import { GlowCard, Hero } from './Magic';
import type { Child } from './HomeCards';
import { useRoles } from '../hooks/useRoles';
import { COACH_CHAT_ENABLED, COMMUNITY_ENABLED } from '../constants/features';
import { colors, display, fonts, radius, spacing } from '../constants/theme';

type Stat = { label: string; hint: string; value?: number; text?: string; suffix?: string };
export type RolePageData = {
  role: PageRole;
  held: boolean;
  pages: PageRole[];
  stats: Stat[];
  next: { eyebrow: string; title: string; detail: string } | null;
  listTitle: string;
  rows: Array<{ title: string; detail: string; badge?: string }>;
  empty: string;
};

/** Loads one role's figures. `load` can be called again to refresh. */
export function useRolePage(role: PageRole | null) {
  const [data, setData] = useState<RolePageData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!role) return;
    try {
      setData(await api<RolePageData>(`/api/role-page?role=${role}`));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load this page.');
    }
  }, [role]);

  useEffect(() => { setData(null); load(); }, [load]);

  // Figures for another role are never shown under this role's header
  return { data: data && data.role === role ? data : null, error, load };
}

type Props = {
  role: PageRole;
  firstName?: string | null;
  data: RolePageData | null;
  error: string | null;
  onRetry: () => void;
  /** The role's four cards (from useHomeCards) */
  cards: HomeCard[] | null;
  /** A parent's children, for the switcher, and the one being shown */
  children?: Child[];
  child?: string | null;
  onChild?: (id: string) => void;
  /** Shown above the stats. Home puts the next match here only while fixtures are switched on. */
  nextSlot?: ReactNode;
};

export function RoleDashboard({ role, firstName, data, error, onRetry, cards, children: kids = [], child, onChild, nextSlot }: Props) {
  const page = ROLE_PAGES[role];
  const router = useRouter();
  const go = (to: Target) => {
    if ('screen' in to) router.push(to.screen as never);
    else router.push({ pathname: '/web', params: { path: to.web, title: to.title, camera: to.camera ? '1' : '0' } });
  };
  const shown = child ?? kids[0]?.id ?? null;
  const { isJunior } = useRoles();
  // One link beneath the cards, for what this role does next
  const more: Array<{ label: string; screen: string }> = [
    ...(role === 'coach' ? [{ label: 'My students', screen: '/my-students' }, { label: 'Report a concern', screen: '/report-concern' }] : []),
    ...(role === 'admin' ? [{ label: 'Safeguarding queue', screen: '/safeguarding-queue' }] : []),
    ...(role === 'parent' ? [{ label: 'Consent and safety', screen: '/parent-controls' }] : []),
    ...(role === 'player' ? [{ label: 'My progress', screen: '/clear-fix' }, { label: '3D replay', screen: '/replay' }, { label: 'Quick quiz', screen: '/quiz' }, { label: 'Daily check-in', screen: '/checkin' }] : []),
    ...(role === 'player' && COACH_CHAT_ENABLED ? [{ label: 'Ask my coach', screen: '/ask-coach' }] : []),
    ...(role === 'player' && COMMUNITY_ENABLED && !isJunior ? [{ label: 'Net Challenges', screen: '/net-challenges' }] : []),
  ];

  if (data && !data.held) {
    return (
      <GlowCard tint={page.from}>
        <Text style={fonts.title}>This page is not open to you yet</Text>
        <Text style={[fonts.small, { marginTop: 6, lineHeight: 19 }]}>
          {role === 'admin'
            ? 'It is for the people who run a club on SHIFTUP. If that should be you, ask your club to make you an admin.'
            : `It is for members with the ${ROLE_NAME[role].toLowerCase()} role. You can ask to add it from your profile, and your club will confirm it.`}
        </Text>
        <Pressable onPress={() => router.push('/(tabs)/profile')} accessibilityRole="button"><Text style={[styles.link, { color: page.from }]}>Go to my profile</Text></Pressable>
      </GlowCard>
    );
  }

  return (
    <View style={styles.wrap}>
      <Hero from={page.from} to={page.to}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}><Text style={{ color: page.from }}>●</Text>  {firstName ? `${firstName.toUpperCase()}, AS A` : 'AS A'}</Text>
            <Text style={styles.title} accessibilityRole="header">{ROLE_NAME[role]}</Text>
          </View>
          <Text style={styles.heroIcon} accessibilityElementsHidden importantForAccessibility="no">{page.icon}</Text>
        </View>
        <Text style={styles.tagline}>{page.tagline}</Text>

        {/* A parent switches between up to three children */}
        {role === 'parent' && kids.length > 0 && (
          <View style={styles.switcher}>
            {kids.map((k) => {
              const on = k.id === shown;
              return (
                <Pressable key={k.id} onPress={() => onChild?.(k.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.pill, on && styles.pillOn]}>
                  <Text style={[styles.pillText, on && { color: colors.white }]}>{k.name}</Text>
                </Pressable>
              );
            })}
            {kids.length < 3 && (
              <Pressable onPress={() => router.push('/register-child' as never)} accessibilityRole="button" style={styles.pill}>
                <Text style={styles.pillText}>+ Add</Text>
              </Pressable>
            )}
          </View>
        )}

        <Pressable onPress={() => go(page.action.to)} accessibilityRole="button" style={({ pressed }) => [styles.action, { backgroundColor: page.from }, pressed && { opacity: 0.85 }]}>
          <Text style={styles.actionText}>{page.action.label}  →</Text>
        </Pressable>
      </Hero>

      {nextSlot}

      {!cards ? <ActivityIndicator color={page.from} style={{ marginTop: spacing.lg }} /> : (
        <View style={styles.grid}>
          {cards.map((card, i) => {
            const target = cardTarget(card.href);
            return (
              <GlowCard key={card.key} index={i + 1} tint={i % 2 === 0 ? page.from : page.to} slot={styles.stat} onPress={target ? () => go(target) : undefined} label={`${card.title}. ${card.headline}`}>
                <Text style={styles.statLabel} numberOfLines={2}>{card.title}</Text>
                <Text style={styles.statValue} numberOfLines={2}>{card.headline}</Text>
                {!!card.detail && <Text style={styles.statHint} numberOfLines={3}>{card.detail}</Text>}
              </GlowCard>
            );
          })}
        </View>
      )}

      {more.map((m) => (
        <Pressable key={m.screen} onPress={() => router.push(m.screen as never)} accessibilityRole="button" style={[styles.more, { borderColor: `${page.from}66` }]}>
          <Text style={[styles.moreText, { color: page.from }]}>{m.label}  ›</Text>
        </Pressable>
      ))}

      {error && !data && !cards && (
        <Pressable onPress={onRetry} accessibilityRole="button"><Text style={[styles.link, { color: page.from }]}>Try again</Text></Pressable>
      )}

      {data?.next && (
        <GlowCard tint={page.from} style={{ backgroundColor: `${page.from}1F`, borderColor: `${page.from}66` }}>
          <Text style={[styles.comingEyebrow, { color: page.from }]}>COMING UP</Text>
          <Text style={styles.comingTitle}>{data.next.title}</Text>
        </GlowCard>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.72)' },
  title: { fontFamily: display.heavy, fontSize: 40, color: colors.white, letterSpacing: -1, marginTop: 6, lineHeight: 46 },
  heroIcon: { fontSize: 48, transform: [{ rotate: '-6deg' }] },
  tagline: { fontSize: 15, lineHeight: 21, color: 'rgba(255,255,255,0.78)', marginTop: 8 },
  switcher: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.md },
  pill: { borderRadius: radius.pill, paddingHorizontal: 13, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  pillOn: { backgroundColor: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.38)' },
  pillText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.75)' },
  action: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 12, marginTop: spacing.lg },
  actionText: { fontSize: 14, fontWeight: '800', color: '#04091A' },
  more: { borderWidth: 1, borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 16 },
  moreText: { fontSize: 15, fontWeight: '800' },
  link: { fontSize: 14, fontWeight: '700', marginTop: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  stat: { flexBasis: '47%', flexGrow: 1, minWidth: 140 },
  statLabel: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.6)' },
  statValue: { fontFamily: display.heavy, fontSize: 22, color: colors.white, letterSpacing: -0.4, marginTop: 6 },
  statHint: { fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.5)', marginTop: 4 },
  comingEyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  comingTitle: { fontFamily: display.heavy, fontSize: 18, color: colors.white, letterSpacing: -0.3, marginTop: 6 },
});
