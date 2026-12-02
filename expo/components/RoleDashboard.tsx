// One role's dashboard: the role's four cards. It is the top of Home, and also the screen at /role/<role>.
// The greeting and role name sit in Home's header; choosing between roles is on the Profile screen.

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../lib/api';
import { ROLE_PAGES, type PageRole } from '../lib/rolePages';
import { GlowCard } from './Magic';
import { HomeCards } from './HomeCards';
import type { HomeCard } from '../lib/homeCards';
import { fonts, spacing } from '../constants/theme';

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
  data: RolePageData | null;
  error: string | null;
  onRetry: () => void;
  /** The four cards for this role (from useHomeCards) */
  cards: HomeCard[] | null;
  /** Shown above the cards. Home puts the next match here only while fixtures are switched on. */
  nextSlot?: ReactNode;
};

export function RoleDashboard({ role, data, error, onRetry, cards, nextSlot }: Props) {
  const page = ROLE_PAGES[role];
  const router = useRouter();

  return (
    <View style={styles.wrap}>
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

      {/* While the role page is still loading, or if it failed, the cards still show: they come from their own call */}
      {(!data || data.held) && (
        <>
          {nextSlot}
          <HomeCards cards={cards} tint={page.from} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  link: { fontSize: 14, fontWeight: '700', marginTop: spacing.md },
});
