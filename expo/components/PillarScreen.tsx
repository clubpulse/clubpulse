// One pillar's page, opened from the footer. The same layout as the website's pillar pages (PillarPageView): a header card,
// then the pillar's pages as two columns of cards that fade in one after another, then "On the way". The pages themselves
// (which ones, in what order, for which role) come from lib/pillars.ts and are unchanged.

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useRoles } from '../hooks/useRoles';
import { communityHome, pillarByKey, pillarTiles, type PillarKey } from '../lib/pillars';
import type { MenuLink } from '../lib/menu';
import { useViewRole, viewerRoles } from '../hooks/useViewRole';
import { COMMUNITY_ENABLED, DEALS_ENABLED, RUN_CHASE_ENABLED, STORE_ENABLED, TAB_EXTRAS_ENABLED } from '../constants/features';
import { Glyph } from './Glyph';
import { PillarHeader } from './PillarHeader';
import { DailyThought } from './DailyThought';
import { JuniorCommunity } from './JuniorCommunity';
import { colors, pillarDisplay, spacing } from '../constants/theme';

// How each pillar earns Scores, in one line
const EARN: Record<PillarKey, string> = {
  technique: 'Earn Scores for analysing your technique.',
  community: 'Earn Scores for turning up for your club.',
  wellness: 'Earn Scores for Warm-Up sessions and Mind Nets weeks.',
  academy: 'Earn Scores for lessons, the daily question and games.',
};

export function PillarScreen({ pillar: key }: { pillar: PillarKey }) {
  const pillar = pillarByKey(key);
  const router = useRouter();
  const { active, isAdmin, isJunior, juniors, approvalQueue } = useRoles();
  // Junior accounts are held back by each screen and by the server; no pillar tile is adult-only
  // Only what the role being viewed sees: a Player gets player tiles, a Parent parent tiles
  const { role } = useViewRole(active);
  const viewer = { roles: viewerRoles(role, active), junior: false, switches: { store: STORE_ENABLED, deals: DEALS_ENABLED, cards: false } };
  const tiles = pillarTiles(key, viewer);
  const groups = key === 'community' ? communityHome(viewer) : null;

  // Under-18s see Community as a locked screen: senior players only, shared with a parent instead
  const lockedForJunior = key === 'community' && isJunior;
  const { top, big, rest, more } = lockedForJunior ? { top: [], big: null, rest: [], more: [] } : tiles;
  const [moreOpen, setMoreOpen] = useState(false);
  const grouped = lockedForJunior || key !== 'community' ? null : groups;
  // Analysis leads with the thing the pillar is for. The other pillars keep the large tile after the four.
  const main: MenuLink[] = key === 'technique' ? [...(big ? [big] : []), ...top] : [...top, ...(big ? [big] : [])];

  const waiting: Record<string, number> = {
    club: isAdmin ? approvalQueue.length : 0,
    children: juniors.filter((j) => j.link_status === 'pending' || !j.consent_given).length,
  };
  const open = (route: string) => router.push(route as never);

  // One page of the pillar as a hairline row: icon, label, one quiet line, chevron. No box around it.
  const card = (tile: MenuLink, i: number, _tint: string, showDetail = false) => (
    <Pressable key={tile.key} onPress={() => open(tile.route)} accessibilityRole="button" accessibilityLabel={`${tile.label}. ${tile.detail}`} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={styles.rowIcon}><Glyph e={tile.icon} size={22} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.cardLabel}>{tile.label}</Text>
        {(showDetail || !!tile.detail) && <Text style={styles.cardDetail} numberOfLines={2}>{tile.detail}</Text>}
      </View>
      {(waiting[tile.key] ?? 0) > 0 && <View style={styles.badge} accessibilityLabel={`${waiting[tile.key]} waiting`}><Text style={styles.badgeText}>{waiting[tile.key]}</Text></View>}
      <Feather name="chevron-right" size={18} color="rgba(255,255,255,0.72)" />
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
        <PillarHeader pillar={pillar} />

        {/* Rewards run through every pillar: what is done here counts towards the Run Chase */}
        {RUN_CHASE_ENABLED && <Pressable onPress={() => open('/rewards')} accessibilityRole="button" accessibilityLabel={`Run Chase. ${EARN[key]} Open your tasks`}
          style={({ pressed }) => [styles.earn, pressed && { opacity: 0.75 }]}>
          <Glyph e="star" size={22} />
          <View style={{ flex: 1 }}>
            <Text style={styles.earnTitle}>Run Chase</Text>
            <Text style={styles.earnText}>{EARN[key]}</Text>
          </View>
          <Text style={styles.earnLink}>My tasks</Text>
          <Feather name="chevron-right" size={16} color={colors.forest} />
        </Pressable>}

        {/* Warm-Up opens with the thought for the day */}
        {key === 'wellness' && <DailyThought />}
        {key === 'wellness' && (
          <Pressable onPress={() => open('/warmup/fitness')} accessibilityRole="button" accessibilityLabel="Fitness basics. Strength, mobility and speed by age group."
            style={({ pressed }) => [styles.earn, pressed && { opacity: 0.75 }]}>
            <Feather name="activity" size={22} color={colors.forest} />
            <View style={{ flex: 1 }}>
              <Text style={styles.earnTitle}>Fitness basics</Text>
              <Text style={styles.earnText}>Strength, mobility and speed, by age group.</Text>
            </View>
            <Feather name="chevron-right" size={16} color={colors.forest} />
          </Pressable>
        )}

        {/* Until the Community is open in the app, the page says so instead of showing a lonely card */}
        {lockedForJunior && <JuniorCommunity tint={pillar.from} />}

        {key === 'community' && !COMMUNITY_ENABLED && !lockedForJunior && (
          <View style={[styles.soonBox, { borderColor: `${pillar.from}44` }]}>
            <Text style={styles.soonText}>Community opens soon: share your progress with cricket people you train with.</Text>
          </View>
        )}

        {grouped && grouped.map((group) => (
          <View key={group.title ?? 'start'} style={{ gap: 14 }}>
            {group.title && <Text style={styles.section} accessibilityRole="header">{group.title}</Text>}
            <View>
              {group.links.map((tile, i) => card(tile, i, pillar.from, true))}
            </View>
          </View>
        ))}

        {!grouped && main.length > 0 && <View>{main.map((tile, i) => card(tile, i, i % 2 === 0 ? pillar.from : pillar.to, key === 'technique'))}</View>}

        {!grouped && more.length > 0 && (
          <View>
            <Pressable onPress={() => setMoreOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: moreOpen }}
              accessibilityLabel={`More. ${more.length} more tools`} style={({ pressed }) => [styles.moreBtn, pressed && { opacity: 0.8 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.moreTitle}>More</Text>
                <Text style={styles.cardDetail}>{more.length} more tools</Text>
              </View>
              <Feather name={moreOpen ? 'chevron-up' : 'chevron-down'} size={18} color="rgba(255,255,255,0.72)" />
            </Pressable>
            {moreOpen && (
              <View style={styles.moreList}>
                {more.map((tile) => (
                  <Pressable key={tile.key} onPress={() => open(tile.route)} accessibilityRole="button" accessibilityLabel={`${tile.label}. ${tile.detail}`}
                    style={({ pressed }) => [styles.moreRow, pressed && { opacity: 0.8 }]}>
                    <View style={styles.rowIcon}><Glyph e={tile.icon} size={20} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.moreTitle}>{tile.label}</Text>
                      <Text style={styles.cardDetail} numberOfLines={2}>{tile.detail}</Text>
                    </View>
                    <Feather name="chevron-right" size={16} color="rgba(255,255,255,0.72)" />
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {!grouped && rest.length > 0 && (
          <>
            <Text style={styles.section} accessibilityRole="header">Extras</Text>
            <View>{rest.map((tile, i) => card(tile, main.length + i, (main.length + i) % 2 === 0 ? pillar.from : pillar.to))}</View>
          </>
        )}

        {key !== 'community' && main.length === 0 && rest.length === 0 && more.length === 0 && (
          <View style={styles.empty}><Text style={styles.emptyText}>There is nothing here for your role yet.</Text></View>
        )}

        {pillar.soon.length > 0 && TAB_EXTRAS_ENABLED && (
          <View style={styles.soonBox} accessibilityLabel="On the way">
            <Text style={styles.section} accessibilityRole="header">On the way</Text>
            <View>
              {pillar.soon.map((item) => <View key={item} style={styles.soonItem}><Text style={styles.soonPillText}>{item}</Text></View>)}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const HAIR = 'rgba(255,255,255,0.08)';
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: 22, paddingBottom: spacing.xxl },
  earn: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 8, borderLeftWidth: 3, borderLeftColor: colors.gold, backgroundColor: '#111936', paddingHorizontal: spacing.md, paddingVertical: 10 },
  earnTitle: { fontFamily: pillarDisplay.bold, fontSize: 17, color: colors.forest, letterSpacing: 0.4, textTransform: 'uppercase' },
  earnText: { fontSize: 13, lineHeight: 18, color: colors.text },
  earnLink: { fontSize: 13, fontWeight: '700', color: colors.forest },
  section: { fontFamily: pillarDisplay.heavy, fontSize: 22, lineHeight: 24, color: colors.text, letterSpacing: 0.2, textTransform: 'uppercase', paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: HAIR },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: HAIR },
  rowIcon: { width: 28, alignItems: 'center' },
  cardLabel: { fontSize: 16, fontWeight: '600', color: colors.text },
  cardDetail: { fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.72)', marginTop: 2 },
  moreBtn: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: HAIR, paddingVertical: 12 },
  moreTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  moreList: { marginTop: 0 },
  moreRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: HAIR, paddingVertical: 12 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 12, fontWeight: '800', color: colors.text },
  empty: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: HAIR, paddingVertical: 22 },
  emptyText: { fontSize: 15, lineHeight: 24, color: 'rgba(255,255,255,0.7)' },
  soonBox: { gap: 4 },
  soonItem: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: HAIR },
  soonPillText: { fontSize: 14, lineHeight: 18, color: 'rgba(255,255,255,0.72)' },
  soonText: { fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.7)' },
});
