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
import { GlowCard } from './Magic';
import { Glyph } from './Glyph';
import { PillarHeader } from './PillarHeader';
import { DailyThought } from './DailyThought';
import { JuniorCommunity } from './JuniorCommunity';
import { colors, pillarDisplay, radius, spacing } from '../constants/theme';

// How each pillar earns Scores, in one line
const EARN: Record<PillarKey, string> = {
  technique: 'Earn Scores for analysing your technique.',
  community: 'Earn Scores for turning up for your club.',
  wellness: 'Earn Scores for Warm-Up sessions and Mind Nets weeks.',
  academy: 'Earn Scores for lessons, the daily question and games.',
};

// The website's card look: a dark glass panel with a faint edge
const CARD = { backgroundColor: 'rgba(9,18,46,0.72)', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 22, padding: 18 } as const;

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

  // Under-18s see Community as a locked screen: 18+ only, shared with a parent instead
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
  // The header's filled button opens the page this pillar is for (its large tile), else its first card
  const first = grouped?.[0]?.links[0] ?? big ?? main[0] ?? rest[0] ?? null;

  const card = (tile: MenuLink, i: number, tint: string, showDetail = false) => (
    <GlowCard key={tile.key} index={i + 1} onPress={() => open(tile.route)} label={`${tile.label}. ${tile.detail}`} slot={styles.slot} style={{ ...CARD, minHeight: showDetail ? 128 : 112 }}>
      <View style={styles.cardTop}>
        <View style={[styles.iconBox, { backgroundColor: `${pillar.from}29`, borderColor: `${pillar.from}57` }]}><Glyph e={tile.icon} size={22} /></View>
        {(waiting[tile.key] ?? 0) > 0 && <View style={styles.badge} accessibilityLabel={`${waiting[tile.key]} waiting`}><Text style={styles.badgeText}>{waiting[tile.key]}</Text></View>}
      </View>
      <View pointerEvents="none" style={styles.arrow} accessibilityElementsHidden importantForAccessibility="no"><Feather name="arrow-up-right" size={16} color="rgba(255,255,255,0.45)" /></View>
      <Text style={styles.cardLabel}>{tile.label}</Text>
      {showDetail && <Text style={styles.cardDetail} numberOfLines={2}>{tile.detail}</Text>}
      <View pointerEvents="none" style={[styles.tint, { backgroundColor: tint }]} />
    </GlowCard>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
        <PillarHeader pillar={pillar} lead={first ? { label: first.label, route: first.route } : null} onOpen={open}
          onHome={() => router.navigate('/(tabs)' as never)} onSwitch={(p) => router.navigate(`/(tabs)/${p.tab}` as never)} />

        {/* Rewards run through every pillar: what is done here counts towards the Run Chase */}
        {RUN_CHASE_ENABLED && <Pressable onPress={() => open('/rewards')} accessibilityRole="button" accessibilityLabel={`Run Chase. ${EARN[key]} Open your tasks`}
          style={({ pressed }) => [styles.earn, pressed && { opacity: 0.75 }]}>
          <Glyph e="star" size={22} />
          <View style={{ flex: 1 }}>
            <Text style={styles.earnTitle}>Run Chase</Text>
            <Text style={styles.earnText}>{EARN[key]}</Text>
          </View>
          <Text style={styles.earnLink}>My tasks</Text>
          <Feather name="chevron-right" size={16} color={colors.gold} />
        </Pressable>}

        {/* Warm-Up opens with the thought for the day */}
        {key === 'wellness' && <DailyThought />}
        {key === 'wellness' && (
          <Pressable onPress={() => open('/warmup/fitness')} accessibilityRole="button" accessibilityLabel="Fitness basics. Strength, mobility and speed by age group."
            style={({ pressed }) => [styles.earn, pressed && { opacity: 0.75 }]}>
            <Feather name="activity" size={22} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <Text style={styles.earnTitle}>Fitness basics</Text>
              <Text style={styles.earnText}>Strength, mobility and speed, by age group.</Text>
            </View>
            <Feather name="chevron-right" size={16} color={colors.gold} />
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
            <View style={styles.grid}>
              {group.links.map((tile, i) => (
                <GlowCard key={tile.key} index={i + 1} onPress={() => open(tile.route)} label={`${tile.label}. ${tile.detail}`} slot={styles.slot} style={{ ...CARD, minHeight: 112 }}>
                  <View style={styles.cardTop}>
                    <View style={[styles.iconBox, { backgroundColor: `${pillar.from}29`, borderColor: `${pillar.from}57` }]}><Glyph e={tile.icon} size={22} /></View>
                    {(waiting[tile.key] ?? 0) > 0 && <View style={styles.badge} accessibilityLabel={`${waiting[tile.key]} waiting`}><Text style={styles.badgeText}>{waiting[tile.key]}</Text></View>}
                  </View>
                  <View pointerEvents="none" style={styles.arrow} accessibilityElementsHidden importantForAccessibility="no"><Feather name="arrow-up-right" size={16} color="rgba(255,255,255,0.45)" /></View>
                  <Text style={styles.cardLabel}>{tile.label}</Text>
                  <Text style={styles.cardDetail} numberOfLines={2}>{tile.detail}</Text>
                  <View pointerEvents="none" style={[styles.tint, { backgroundColor: i % 2 === 0 ? pillar.from : pillar.to }]} />
                </GlowCard>
              ))}
            </View>
          </View>
        ))}

        {!grouped && main.length > 0 && <View style={styles.grid}>{main.map((tile, i) => card(tile, i, i % 2 === 0 ? pillar.from : pillar.to, key === 'technique'))}</View>}

        {!grouped && more.length > 0 && (
          <View>
            <Pressable onPress={() => setMoreOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: moreOpen }}
              accessibilityLabel={`More. ${more.length} more tools`} style={({ pressed }) => [styles.moreBtn, pressed && { opacity: 0.8 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.moreTitle}>More</Text>
                <Text style={styles.cardDetail}>{more.length} more tools</Text>
              </View>
              <Feather name={moreOpen ? 'chevron-up' : 'chevron-down'} size={18} color="rgba(255,255,255,0.55)" />
            </Pressable>
            {moreOpen && (
              <View style={styles.moreList}>
                {more.map((tile) => (
                  <Pressable key={tile.key} onPress={() => open(tile.route)} accessibilityRole="button" accessibilityLabel={`${tile.label}. ${tile.detail}`}
                    style={({ pressed }) => [styles.moreRow, pressed && { opacity: 0.8 }]}>
                    <View style={[styles.iconBox, { backgroundColor: `${pillar.from}29`, borderColor: `${pillar.from}57` }]}><Glyph e={tile.icon} size={20} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.moreTitle}>{tile.label}</Text>
                      <Text style={styles.cardDetail} numberOfLines={2}>{tile.detail}</Text>
                    </View>
                    <Feather name="chevron-right" size={16} color="rgba(255,255,255,0.45)" />
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}

        {!grouped && rest.length > 0 && (
          <>
            <Text style={styles.section} accessibilityRole="header">Extras</Text>
            <View style={styles.grid}>{rest.map((tile, i) => card(tile, main.length + i, (main.length + i) % 2 === 0 ? pillar.from : pillar.to))}</View>
          </>
        )}

        {key !== 'community' && main.length === 0 && rest.length === 0 && more.length === 0 && (
          <View style={styles.empty}><Text style={styles.emptyText}>There is nothing here for your role yet.</Text></View>
        )}

        {pillar.soon.length > 0 && TAB_EXTRAS_ENABLED && (
          <View style={styles.soonBox} accessibilityLabel="On the way">
            <Text style={styles.soonEyebrow} accessibilityRole="header">On the way</Text>
            <View style={styles.soonRow}>
              {pillar.soon.map((item) => <View key={item} style={styles.soonPill}><Text style={styles.soonPillText}>{item}</Text></View>)}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: 18, paddingBottom: spacing.xxl },
  earn: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(239,200,74,0.35)', backgroundColor: 'rgba(239,200,74,0.08)', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  earnTitle: { fontSize: 13, fontWeight: '800', color: colors.gold, letterSpacing: 0.3 },
  earnText: { fontSize: 13, lineHeight: 18, color: colors.text },
  earnLink: { fontSize: 13, fontWeight: '700', color: colors.gold },
  section: { fontFamily: pillarDisplay.heavy, fontSize: 18, color: colors.white, letterSpacing: -0.2, marginTop: 6, marginBottom: -4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  slot: { flexBasis: '46%', flexGrow: 1, minWidth: 140 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 24 },
  iconBox: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  arrow: { position: 'absolute', top: 18, right: 18 },
  cardLabel: { fontSize: 15, fontWeight: '700', color: colors.white, marginTop: 14 },
  cardDetail: { fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.62)', marginTop: 4 },
  moreBtn: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(9,18,46,0.72)', paddingHorizontal: 16, paddingVertical: 12 },
  moreTitle: { fontSize: 15, fontWeight: '700', color: colors.white },
  moreList: { gap: 8, marginTop: 8 },
  moreRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(9,18,46,0.72)', paddingHorizontal: 14, paddingVertical: 10 },
  tint: { position: 'absolute', top: 0, left: 0, right: 0, height: 2, opacity: 0.55 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 12, fontWeight: '800', color: colors.white },
  empty: { ...CARD, borderWidth: 1, padding: 26 },
  emptyText: { fontSize: 15, lineHeight: 24, color: 'rgba(255,255,255,0.7)' },
  soonBox: { borderRadius: radius.xl + 2, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.16)', padding: 20, gap: 12 },
  soonEyebrow: { fontSize: 13, fontWeight: '700', letterSpacing: 1.3, textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)' },
  soonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  soonPill: { borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.05)', paddingVertical: 7, paddingHorizontal: 13 },
  soonPillText: { fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.74)' },
  soonText: { fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.7)' },
});
