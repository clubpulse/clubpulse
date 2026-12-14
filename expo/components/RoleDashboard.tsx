// One role's Home, as in the launch designs: a hero card in the role's colour, the day's cricket line,
// four stat cards, and one "Coming up" line. It is the top of Home, and also the screen at /role/<role>.
// The role is chosen under the greeting. The greeting and points sit in the top bar.

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from './LogoLoader';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { ROLE_PAGES, type PageRole, type Target } from '../lib/rolePages';
import { ROLE_NAME, cardTarget, type HomeCard } from '../lib/homeCards';
import { GlowCard } from './Magic';
import { DailyQuote } from './DailyQuote';
import { C, Chips, Header, LimeCard, List, Note, Prompt, Tiles, type Row, type TileItem } from './v6/Blocks';
import type { Child } from './HomeCards';
import { useRoles } from '../hooks/useRoles';
import { COACH_CHAT_ENABLED } from '../constants/features';
import { colors, fonts, spacing } from '../constants/theme';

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

const CARD_ICON: Record<string, TileItem['icon']> = {
  next: 'play-circle-outline', score: 'star-outline', fix: 'flag-outline', checkin: 'pulse-outline',
  session: 'calendar-outline', clips: 'film-outline', wellness: 'heart-outline', messages: 'chatbubble-outline',
  children: 'people-outline', week: 'trending-up-outline', alerts: 'notifications-outline', concern: 'shield-outline',
  progress: 'stats-chart-outline',
};
const TILE_COLOURS = [C.teal, C.pink, C.blue, C.amber];
const MORE_ICON: Record<string, Row['icon']> = {
  '/my-students': 'people-outline', '/report-concern': 'shield-outline', '/safeguarding-queue': 'shield-checkmark-outline', '/parent-controls': 'lock-closed-outline',
  '/clear-fix': 'flag-outline', '/replay': 'videocam-outline', '/quiz': 'help-circle-outline', '/checkin': 'pulse-outline', '/ask-coach': 'chatbubble-outline', '/net-challenges': 'trophy-outline',
};

/** "Saturday morning": the day and part of day, as the design's Home header reads. */
function dayPart(now = new Date()) {
  const h = now.getHours();
  return `${now.toLocaleDateString('en-GB', { weekday: 'long' })} ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}`;
}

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
    ...(role === 'player' && !isJunior ? [{ label: 'Net Challenges', screen: '/net-challenges' }] : []),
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

  // The design's Home: a Lime card for the one thing to do, the Coach AI prompt, then the rest as tiles. The wording is the server's.
  const lead = cards?.find((c) => c.key === 'fix') ?? cards?.[0] ?? null;
  const rest = (cards ?? []).filter((c) => c !== lead);
  const leadTarget = lead ? cardTarget(lead.href) : null;
  const tiles: TileItem[] = rest.map((card, i) => {
    const target = cardTarget(card.href);
    const colour = TILE_COLOURS[i % TILE_COLOURS.length];
    return { label: card.title.toUpperCase(), title: card.headline, sub: card.detail || undefined, color: colour, icon: CARD_ICON[card.key] ?? 'ellipse-outline', onPress: target ? () => go(target) : undefined };
  });
  const pairs: TileItem[][] = [];
  for (let i = 0; i < tiles.length; i += 2) pairs.push(tiles.slice(i, i + 2));
  const extra: TileItem[] = role === 'player' && !isJunior ? [
    { label: 'COMMUNITY', title: 'Progress feed', sub: 'Junior spaces require parent approval', color: C.blue, icon: 'people-outline', onPress: () => router.navigate('/(tabs)/community' as never) },
    { label: 'FIND A COACH', title: 'DBS-verified coaches', sub: '1-to-1 sessions and clip reviews', color: C.amber, icon: 'person-outline', onPress: () => router.push({ pathname: '/web', params: { path: '/coaching', title: 'Coaches' } } as never) },
  ] : [];
  const rows: Row[] = more.map((m) => ({ key: m.screen, title: m.label, color: C.lime, icon: MORE_ICON[m.screen] ?? 'chevron-forward-outline', onPress: () => router.push(m.screen as never) }));

  return (
    <View style={styles.wrap}>
      <Header sub={dayPart()} title={firstName ? `Hi, ${firstName}` : ROLE_NAME[role]} />
      <DailyQuote />

      {/* A parent switches between up to three children */}
      {role === 'parent' && kids.length > 0 && (
        <Chips<string> value={shown ?? ''} onChange={(id) => (id === '__add' ? router.push('/register-child' as never) : onChild?.(id))}
          items={[...kids.map((k) => [k.id, k.name] as [string, string]), ...(kids.length < 3 ? [['__add', '+ Add'] as [string, string]] : [])]} />
      )}

      {nextSlot}

      {!cards ? <ActivityIndicator color={C.lime} style={{ marginTop: spacing.lg }} /> : (
        <>
          {lead && <LimeCard label={lead.title.toUpperCase()} title={lead.headline} body={lead.detail || undefined} cta={leadTarget ? lead.cta : undefined} onPress={leadTarget ? () => go(leadTarget) : undefined} />}
          {role === 'player' && <Prompt text="Ask Coach AI about your last clip" onPress={() => router.navigate('/(tabs)/companion' as never)} />}
          {pairs.map((pair, i) => <Tiles key={i} items={pair} />)}
          {extra.length > 0 && <Tiles items={extra} />}
        </>
      )}

      {rows.length > 0 && <List items={rows} />}

      {error && !data && !cards && (
        <Pressable onPress={onRetry} accessibilityRole="button"><Text style={[styles.link, { color: C.lime }]}>Try again</Text></Pressable>
      )}

      {data?.next && <Note text={`COMING UP · ${data.next.title}`} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  link: { fontSize: 14, fontWeight: '700', marginTop: spacing.md },
});
