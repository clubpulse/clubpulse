// One role's dashboard: Player, Coach, Parent or Club Admin. An animated header in the role's colours
// and the role's four cards. It is the top of Home, and also the screen at /role/<role>.

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { ROLE_PAGES, type PageRole, type Target } from '../lib/rolePages';
import { GlowCard, Hero } from './Magic';
import { HomeCards } from './HomeCards';
import type { HomeCard } from '../lib/homeCards';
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
  firstName: string;
  data: RolePageData | null;
  error: string | null;
  onRetry: () => void;
  onSwitch: (role: PageRole) => void;
  /** The four cards for this role (from useHomeCards) */
  cards: HomeCard[] | null;
  cardsError: string | null;
  onRetryCards: () => void;
  /** Shown above the cards. Home puts the next match here only while fixtures are switched on. */
  nextSlot?: ReactNode;
};

export function RoleDashboard({ role, firstName, data, error, onRetry, onSwitch, cards, cardsError, onRetryCards, nextSlot }: Props) {
  const page = ROLE_PAGES[role];
  const router = useRouter();

  const go = (to: Target) => {
    if ('screen' in to) router.push(to.screen as never);
    else router.push({ pathname: '/web', params: { path: to.web, title: to.title, camera: to.camera ? '1' : '0' } });
  };

  return (
    <View style={styles.wrap}>
        <Hero from={page.from} to={page.to}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}><Text style={{ color: page.from }}>●</Text>  {firstName.toUpperCase()}, {page.lead.toUpperCase()}</Text>
              <Text style={styles.title} accessibilityRole="header">{page.title}</Text>
            </View>
            <Text style={styles.heroIcon} accessibilityElementsHidden importantForAccessibility="no">{page.icon}</Text>
          </View>
          <Text style={styles.tagline}>{page.tagline}</Text>

          <Pressable onPress={() => go(page.action.to)} accessibilityRole="button" style={({ pressed }) => [styles.action, { backgroundColor: page.from }, pressed && { opacity: 0.85 }]}>
            <Text style={styles.actionText}>{page.action.label}  →</Text>
          </Pressable>

          {/* Moving between the roles this person holds */}
          {data && data.pages.length > 1 && (
            <View style={styles.switcher} accessibilityRole="tablist">
              {data.pages.map((r) => {
                const on = r === role;
                return (
                  <Pressable key={r} onPress={() => { if (!on) onSwitch(r); }} accessibilityRole="tab" accessibilityState={{ selected: on }}
                    style={[styles.pill, on && styles.pillOn]}>
                    <Text style={[styles.pillText, on && { color: colors.white }]}>{ROLE_PAGES[r].icon}  {ROLE_PAGES[r].title}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </Hero>

        {!data && !error && <ActivityIndicator color={page.from} style={{ marginTop: spacing.xl }} />}
        {error && !data && (
          <GlowCard>
            <Text style={fonts.regular}>{error}</Text>
            <Pressable onPress={onRetry} accessibilityRole="button"><Text style={[styles.link, { color: page.from }]}>Try again</Text></Pressable>
          </GlowCard>
        )}

        {data && !data.held && (
          <GlowCard tint={page.from}>
            <Text style={fonts.title}>This page is not open to you yet</Text>
            <Text style={[fonts.small, { marginTop: 6, lineHeight: 19 }]}>
              {role === 'admin'
                ? 'It is for the people who run a club on SHIFTUP. If that should be you, ask your club to make you an admin.'
                : `It is for members with the ${page.title.toLowerCase()} role. You can ask to add it from your profile, and your club will confirm it.`}
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/profile')} accessibilityRole="button"><Text style={[styles.link, { color: page.from }]}>Go to my profile</Text></Pressable>
          </GlowCard>
        )}

        {data?.held && (
          <>
            {nextSlot}
            <HomeCards cards={cards} error={cardsError} onRetry={onRetryCards} tint={page.from} />
          </>
        )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.4, color: 'rgba(255,255,255,0.72)' },
  title: { fontFamily: display.heavy, fontSize: 44, color: colors.white, letterSpacing: -1, marginTop: 6, lineHeight: 50 },
  heroIcon: { fontSize: 52, transform: [{ rotate: '-6deg' }] },
  tagline: { fontSize: 15, lineHeight: 21, color: 'rgba(255,255,255,0.74)', marginTop: 8 },
  action: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 12, marginTop: spacing.lg },
  actionText: { fontSize: 14, fontWeight: '800', color: '#04091A' },
  switcher: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.lg },
  pill: { borderRadius: radius.pill, paddingHorizontal: 13, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  pillOn: { backgroundColor: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.38)' },
  pillText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.75)' },
  link: { fontSize: 14, fontWeight: '700', marginTop: spacing.md },
});
