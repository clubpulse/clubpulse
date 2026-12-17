// Home at launch: a greeting and the role, then that role's dashboard. A player sees four calm blocks (quote, Lime fix card,
// Coach AI prompt, Next step and This week). Today's Steps lives in the Wellness tab for a player, and stays on Home for the other roles.
// The streak, Bonus Points, the Scorebook list, Rewards and the next-fixture card are parked behind flags
// (HOME_EXTRAS_ENABLED, FIXTURES_ENABLED). The role under the greeting switches what Home and the footer show.

import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator } from '../../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StreakCard } from '../../components/StreakCard';
import { useScoresWallet } from '../../hooks/useScoresWallet';
import { useSteps } from '../../hooks/useSteps';
import { useAuth } from '../../hooks/useAuth';
import { useRoles } from '../../hooks/useRoles';
import { api, ApiError } from '../../lib/api';
import { ROLE_CONFIG, pendingRoles } from '../../lib/roles';
import { menuFor, type MenuGroup } from '../../lib/menu';
import { useViewRole } from '../../hooks/useViewRole';
import { StepsCard } from '../../components/StepsCard';
import { RoleDashboard, useRolePage } from '../../components/RoleDashboard';
import { useHomeCards } from '../../components/HomeCards';
import { RoleSwitch } from '../../components/RoleSwitch';
import { firstNameOf } from '../../lib/names';
import { UpsellBanner } from '../../components/UpsellBanner';
import { DEALS_ENABLED, FIXTURES_ENABLED, HOME_EXTRAS_ENABLED, PAID_SCRATCH_CARDS_ENABLED, STORE_ENABLED, VOLUNTEERS_ENABLED } from '../../constants/features';
import { colors, display, fonts, radius, spacing } from '../../constants/theme';

import { Glyph } from '../../components/Glyph';
type Home = {
  club: string | null;
  junior: boolean;
  fixture: { id: string; opponent: string; date: string; time: string | null; venue: string | null; format: string; myStatus: string } | null;
  streak: { day: number; doneToday: boolean };
  league: { rank: number; behind: number; aheadRank: number | null } | null;
  cards: { on: boolean; waiting: number; milestone: number | null; into: number; hint: string | null };
  insights: string[];
  recent: Array<{ id: string; title: string; amount: number }>;
};

const FORMAT: Record<string, string> = { league: 'League match', cup: 'Cup match', friendly: 'Friendly', tour: 'Tour match' };
const num = (n: number) => n.toLocaleString('en-GB');

function matchWhen(date: string, time: string | null) {
  const day = new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  if (!time) return { day, time: null as string | null };
  const [h, m] = time.split(':').map(Number);
  return { day, time: `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` };
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { wallet, refresh: refreshWallet } = useScoresWallet();
  const steps = useSteps();
  const router = useRouter();
  const { roles, active, isAdmin, isCoach, isPlayer, juniors, approvalQueue, loading: rolesLoading, error: rolesError, refresh: refreshRoles } = useRoles();
  const [refreshing, setRefreshing] = useState(false);
  const [home, setHome] = useState<Home | null>(null);
  const [homeError, setHomeError] = useState(false);
  const [rewardsReady, setRewardsReady] = useState(0);
  const [saving, setSaving] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [open, setOpen] = useState<string | null>('scores');

  // The role being viewed: the one chosen on Profile (remembered on this phone), or the first one held
  const { role: viewRole, pages, setRole } = useViewRole(active);
  const role = rolesLoading && active.length === 0 ? null : viewRole;
  const rolePage = useRolePage(role);
  const loadRolePage = rolePage.load;
  const [child, setChild] = useState<string | null>(null);
  const homeCards = useHomeCards(role, child);
  const loadCards = homeCards.load;

  const loadHome = useCallback(async () => {
    try {
      setHome(await api<Home>('/api/home'));
      setHomeError(false);
    } catch {
      setHomeError(true);
    }
  }, []);

  // Roles, rewards and Scores all change elsewhere in the app, so reload on return
  useFocusEffect(
    useCallback(() => {
      refreshRoles();
      refreshWallet();
      loadHome();
      loadRolePage();
      loadCards();
      api<{ ready: number }>('/api/rewards').then((r) => setRewardsReady(r.ready)).catch(() => setRewardsReady(0));
    }, [refreshRoles, refreshWallet, loadHome, loadRolePage, loadCards]),
  );

  // A steps sync can add Scores a moment after Home opens, so reload the wallet when one lands
  const stepsScoresToday = steps.result?.totalScoresToday;
  useEffect(() => {
    if (stepsScoresToday !== undefined) refreshWallet();
  }, [stepsScoresToday, refreshWallet]);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshWallet(), steps.refresh(), refreshRoles(), loadHome(), loadRolePage(), loadCards()]);
    setRefreshing(false);
  }, [refreshWallet, steps, refreshRoles, loadHome, loadRolePage, loadCards]);

  const firstName = firstNameOf(user?.user_metadata?.full_name as string | undefined);
  const pending = pendingRoles(roles);
  const balance = (wallet?.flexi_balance ?? 0) + (wallet?.reward_balance ?? 0);
  // Players and coaches get the playing parts, and so does anyone with no role yet. A club admin
  // gets them only as a player too.
  const plays = isPlayer || isCoach || active.length === 0;
  const pendingJuniors = juniors.filter((j) => j.link_status === 'pending' || !j.consent_given).length;
  const badges: Record<string, number> = { club: isAdmin ? approvalQueue.length : 0, children: pendingJuniors, rewards: rewardsReady };

  // The four pillars are in the footer, so Home's menu keeps only Rewards
  const groups = menuFor({
    roles: active,
    junior: home?.junior ?? false,
    switches: { store: STORE_ENABLED, deals: DEALS_ENABLED, cards: home?.cards.on ?? false },
  }).filter((g) => g.key === 'scores');

  async function reply(status: 'available' | 'unavailable' | 'unknown') {
    if (!home?.fixture || saving) return;
    const before = home.fixture.myStatus;
    setSaving(true);
    setMatchError('');
    setHome({ ...home, fixture: { ...home.fixture, myStatus: status } });
    try {
      await api('/api/home/availability', { method: 'POST', body: { fixtureId: home.fixture.id, status } });
    } catch (e) {
      setHome((h) => (h?.fixture ? { ...h, fixture: { ...h.fixture, myStatus: before } } : h));
      setMatchError(e instanceof ApiError ? e.message : 'Could not save. Please try again.');
    }
    setSaving(false);
  }

  const fixture = home?.fixture ?? null;
  const when = fixture ? matchWhen(fixture.date, fixture.time) : null;
  const available = fixture?.myStatus === 'available';
  const cards = home?.cards;

  // A request to become a volunteer is not shown while volunteering is parked
  const waitingRoles = pending.filter((r) => VOLUNTEERS_ENABLED || r !== 'volunteer');

  const matchCard = (
    <View style={styles.hero}>
      <Text style={styles.heroEyebrow}>Next fixture{when ? ` · ${when.day}` : ''}</Text>
      {!home && !homeError ? (
        <ActivityIndicator size="large" color={colors.white} style={{ alignSelf: 'flex-start', marginVertical: spacing.md }} />
      ) : fixture ? (
        <>
          <Text style={styles.heroTitle}>{home?.club ?? 'Your club'} v {fixture.opponent}</Text>
          <Text style={styles.heroSub}>{[when?.time, fixture.venue, FORMAT[fixture.format] ?? null].filter(Boolean).join(' · ')}</Text>
          {!!matchError && <Text style={[styles.heroSub, { color: '#FCA5A5' }]}>{matchError}</Text>}
          {plays && (
            <View style={styles.heroButtons}>
              <Pressable
                onPress={() => reply(available ? 'unknown' : 'available')}
                disabled={saving}
                accessibilityRole="button"
                accessibilityState={{ selected: available }}
                style={[styles.heroBtn, { backgroundColor: available ? colors.success : colors.white }]}
              >
                <Text style={[styles.heroBtnText, { color: available ? '#052E16' : '#2A3A08' }]}>{available ? '✓ You are available' : "I'm available"}</Text>
              </Pressable>
              {!available && (
                <Pressable onPress={() => reply('unavailable')} disabled={saving} accessibilityRole="button" style={[styles.heroBtn, styles.heroBtnGhost]}>
                  <Text style={[styles.heroBtnText, { color: colors.white }]}>{fixture.myStatus === 'unavailable' ? "✗ Can't play" : "Can't play"}</Text>
                </Pressable>
              )}
            </View>
          )}
        </>
      ) : (
        <>
          <Text style={styles.heroTitle}>No fixtures yet</Text>
          <Text style={styles.heroSub}>Your club has not added its next match.</Text>
        </>
      )}
    </View>
  );
  // A player sees the next match straight after their figures
  const matchInDashboard = role === 'player';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={colors.gold} />}
      >
        {/* ── Club and Scores ── */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Good {getGreeting()}{firstName ? `, ${firstName}` : ''}</Text>
            {role && <RoleSwitch role={role} pages={pages} onPick={setRole} />}
          </View>
          <Pressable onPress={() => router.push('/launch-scores')} style={styles.scoreBadge} accessibilityRole="button" accessibilityLabel={`${num(balance)} Scores. Open your Scores`}>
            <Text style={styles.scoreBadgeText}>★ {num(balance)}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/(tabs)/profile')} style={styles.profileBtn} accessibilityRole="button" accessibilityLabel="Your profile">
            <Ionicons name="person" size={17} color={colors.white} />
          </Pressable>
        </View>

        {/* ── The dashboard for the role this person is using ── */}
        {rolesLoading && !role ? (
          <ActivityIndicator size="large" color={colors.gold} style={{ marginVertical: spacing.xl }} />
        ) : role ? (
          <RoleDashboard
            role={role}
            data={rolePage.data}
            error={rolePage.error}
            onRetry={rolePage.load}
            cards={homeCards.cards}
            children={homeCards.children}
            child={child}
            onChild={setChild}
            firstName={firstName}
            hideHeader
            nextSlot={FIXTURES_ENABLED && matchInDashboard ? matchCard : undefined}
          />
        ) : null}

        {HOME_EXTRAS_ENABLED && ((VOLUNTEERS_ENABLED && active.includes('volunteer')) || waitingRoles.length > 0) && (
          <View style={styles.roleBadgeRow}>
            {VOLUNTEERS_ENABLED && active.includes('volunteer') && (
              <Pressable onPress={() => router.push('/(tabs)/shifts')} accessibilityRole="button" accessibilityLabel="Volunteer. Open volunteer shifts"
                style={({ pressed }) => [styles.roleBadge, { backgroundColor: ROLE_CONFIG.volunteer.dimColor, borderWidth: 1, borderColor: `${ROLE_CONFIG.volunteer.color}55` }, pressed && { opacity: 0.7 }]}>
                <Text style={[styles.roleBadgeText, { color: ROLE_CONFIG.volunteer.color }]}>{ROLE_CONFIG.volunteer.label}  ›</Text>
              </Pressable>
            )}
            {waitingRoles.map((r) => (
              <View key={`p-${r}`} style={[styles.roleBadge, { backgroundColor: 'rgba(255,255,255,0.04)' }]}>
                <Text style={[styles.roleBadgeText, { color: colors.textMuted as string }]}>{ROLE_CONFIG[r].label} · waiting for your club</Text>
              </View>
            ))}
          </View>
        )}

        {rolesError && (
          <View style={styles.notice}>
            <Text style={fonts.small}>We couldn&apos;t load everything, so some parts may be missing. Pull down to try again.</Text>
          </View>
        )}

        {/* ── Next match: inside the player dashboard, otherwise here ── */}
        {FIXTURES_ENABLED && !matchInDashboard && matchCard}

        {/* ── A card waiting to be scratched ── */}
        {PAID_SCRATCH_CARDS_ENABLED && cards?.on && cards.waiting > 0 && (
          <Pressable onPress={() => router.push('/scratch-cards')} accessibilityRole="button" style={({ pressed }) => [styles.prompt, pressed && { opacity: 0.75 }]}>
            <Glyph e="admission-tickets" size={20} />
            <View style={{ flex: 1 }}>
              <Text style={styles.promptTitle}>{cards.waiting} scratch {cards.waiting === 1 ? 'card' : 'cards'} to open</Text>
              <Text style={fonts.small}>Tap to scratch</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
          </Pressable>
        )}

        {/* ── Steps: a player has them in the Wellness tab; coaches, parents and admins have no Wellness tab, so theirs stay here ── */}
        {role && role !== 'player' && (
          <StepsCard steps={steps.steps} source={steps.source} status={steps.status} syncing={steps.syncing} result={steps.result} error={steps.error} onSync={refreshAll} />
        )}
        {HOME_EXTRAS_ENABLED && <StreakCard streakDay={steps.result?.streakDay ?? 0} onUsed={refreshWallet} />}

        {/* ── Parked at launch: Rewards, the Scorebook list and the upsell ── */}
        {HOME_EXTRAS_ENABLED && (
          <>
            {/* ── Menu, by role ── */}
            {groups.map((group) => (
              <MenuSection
                key={group.key}
                group={group}
                open={open === group.key}
                onToggle={() => setOpen(open === group.key ? null : group.key)}
                badges={badges}
                onOpen={(route) => router.push(route as never)}
              />
            ))}

            {/* ── Recent ── */}
            <Text style={styles.recentTitle}>Scorebook</Text>
            {(home?.recent ?? []).length === 0 ? (
              <Text style={fonts.small}>Nothing yet. Check in, walk or mark your availability to start earning.</Text>
            ) : (
              home!.recent.map((r) => (
                <View key={r.id} style={styles.recentRow}>
                  <Text style={[fonts.regular, { flex: 1 }]} numberOfLines={1}>{r.title}</Text>
                  <Text style={[styles.recentAmount, { color: r.amount >= 0 ? colors.success : colors.danger }]}>
                    {r.amount >= 0 ? '+' : '−'}{num(Math.abs(r.amount))}
                  </Text>
                </View>
              ))
            )}

            <UpsellBanner trigger="social_proof" />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Pieces ───────────────────────────────────────────────────────────────────

function MenuSection({ group, open, onToggle, badges, onOpen }: {
  group: MenuGroup; open: boolean; onToggle: () => void; badges: Record<string, number>; onOpen: (route: string) => void;
}) {
  const waiting = group.links.reduce((a, l) => a + (badges[l.key] ?? 0), 0);
  return (
    <View style={[styles.group, open && { borderColor: `${group.tint}66` }]}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.groupHead}>
        <View style={[styles.groupIcon, { backgroundColor: `${group.tint}26`, borderColor: `${group.tint}66` }]}>
          <Glyph e={group.icon} size={20} />
        </View>
        <Text style={[fonts.title, { flex: 1 }]}>{group.label}</Text>
        {waiting > 0 && !open && (
          <View style={styles.notifBadge}><Text style={styles.notifText}>{waiting}</Text></View>
        )}
        <Text style={[styles.groupCount, { color: group.tint }]}>{group.links.length}</Text>
        <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={16} color={colors.textSubtle} />
      </Pressable>
      {open && group.links.map((link) => (
        <Pressable key={link.key} onPress={() => onOpen(link.route)} accessibilityRole="button" style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.7 }]}>
          <Glyph e={link.icon} size={20} />
          <View style={{ flex: 1 }}>
            <Text style={styles.linkLabel}>{link.label}</Text>
            <Text style={fonts.small} numberOfLines={1}>{link.detail}</Text>
          </View>
          {(badges[link.key] ?? 0) > 0 && (
            <View style={styles.notifBadge}><Text style={styles.notifText}>{badges[link.key]}</Text></View>
          )}
          <Ionicons name="chevron-forward" size={14} color={colors.textSubtle} />
        </Pressable>
      ))}
    </View>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  greeting: { fontFamily: display.heavy, fontSize: 18, color: colors.white, letterSpacing: -0.3 },
  profileBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  scoreBadge: {
    backgroundColor: colors.goldDim as string, borderWidth: 1, borderColor: colors.goldBorder as string,
    borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2,
  },
  scoreBadgeText: { color: colors.gold, fontWeight: '700', fontSize: 13 },
  roleBadgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  roleBadgeText: { fontSize: 11, fontWeight: '600' },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface1, borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(198,255,26,0.35)', padding: spacing.md },
  promptTitle: { fontSize: 15, fontWeight: '700', color: colors.gold },
  notice: { backgroundColor: colors.surface1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border as string, padding: spacing.md },

  hero: { backgroundColor: '#C6FF1A', borderRadius: radius.xl, borderWidth: 1, borderColor: 'rgba(198,255,26,0.45)', padding: spacing.xl },
  heroEyebrow: { color: '#F1FFC4', fontSize: 13, fontWeight: '600' },
  heroTitle: { color: colors.white, fontFamily: display.heavy, fontSize: 20, letterSpacing: -0.5, marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 14, marginTop: 6 },
  heroButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg },
  heroBtn: { borderRadius: radius.md, paddingVertical: 11, paddingHorizontal: 18 },
  heroBtnGhost: { backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  heroBtnText: { fontSize: 14, fontWeight: '700' },


  group: { backgroundColor: colors.surface1, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border as string, overflow: 'hidden' },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  groupIcon: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  groupCount: { fontSize: 12, fontWeight: '800' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 10, paddingHorizontal: spacing.md, borderTopWidth: 1, borderTopColor: colors.border2 as string },
  linkIcon: { fontSize: 18, width: 36, textAlign: 'center' },
  linkLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  notifBadge: { backgroundColor: colors.danger, minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  notifText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  recentTitle: { fontSize: 17, fontWeight: '700', color: colors.white, marginTop: spacing.sm },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border2 as string },
  recentAmount: { fontSize: 14, fontWeight: '700' },
});
