import { Glyph } from '@/components/icons/Glyph';
import type { CSSProperties } from 'react';
import { cookies } from 'next/headers';
import { fetchProfile } from '@/lib/profile/service';
import { ROLE_COOKIE, homeRole, rolePagesFor, roleTools } from '@/lib/nav/role-pages';
import { getRoleData } from '@/lib/roles/data';
import { RolePageView } from '@/components/roles/RolePageView';
import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getRecentActivity } from '@/lib/activity/service';
import { getPrimaryClubId } from '@/lib/scores/context';
import { getPlaySummary } from '@/lib/actions/scores-engine';
import { getMyFixtures } from '@/lib/actions/availability';
import { formatScores } from '@/lib/utils/format';
import { NextMatchCard } from '@/components/dashboard/NextMatchCard';
import { getAudience } from '@/lib/nav/audience';
import { adultFeaturesBlocked, asAdmin, isParked, playsCricket } from '@/lib/nav/menu';
import { getAdminClubIds } from '@/lib/mobile/club-data';
import { PILLARS, pillarCounts } from '@/lib/nav/pillars';
import { getPillarFacts } from '@/lib/nav/pillar-facts';
import { MagicCard } from '@/components/magic/MagicCard';
import { redirect } from 'next/navigation';
import { landingPath } from '@/lib/nav/hubs';
import { getHomeCards, type HomeRole } from '@/lib/home/cards';
import { HomeGreeting } from '@/components/home/HomeGreeting';
import { TodayPlayer } from '@/components/home/TodayPlayer';
import { HomeTabs } from '@/components/home/HomeTabs';
import { PlayerProgress } from '@/components/home/PlayerProgress';
import { PlayerSchedule } from '@/components/home/PlayerSchedule';
import { getPaidAccess } from '@/lib/billing/access';
import { loadBookings } from '@/lib/home/player-home.server';
import { empty, failed, fixtureItems, mergeSchedule, ok, upcomingBookingItems, type FixtureRow, type Loaded, type ScheduleItem } from '@/lib/home/player-home';

const SYNE = "var(--font-syne), 'Barlow Condensed', sans-serif";
const hint: CSSProperties = { fontSize: '13px', color: 'rgba(255,255,255,0.72)', margin: '4px 0 0' };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ as?: string; child?: string; seg?: string }> }) {
  const user = await requireUser();
  const supabase = await createClient();
  const [{ as: asked, child, seg: segParam }, jar, clubId, base, adminClubs] = await Promise.all([
    searchParams,
    cookies(),
    getPrimaryClubId(user.id),
    getAudience(user.id),
    getAdminClubIds(user.id),
  ]);

  // A club admin is recognised the same way the menu recognises one
  const audience = adminClubs.length > 0 ? asAdmin(base) : base;
  const pages = rolePagesFor(audience);
  const page = homeRole(audience, asked, jar.get(ROLE_COOKIE)?.value);
  // A coach lands on Students and a parent on My Juniors, their first tab, exactly as on the phone
  if (page?.role === 'coach' || page?.role === 'parent') redirect(landingPath(page.role));

  const playerHome = page?.role === 'player';
  const [profile, play, fixtures, club, activity, roleData, cards] = await Promise.all([
    fetchProfile(supabase, user.id),
    getPlaySummary(),
    clubId ? getMyFixtures(clubId) : Promise.resolve([]),
    clubId ? createAdminClient().from('clubs').select('name').eq('id', clubId).maybeSingle() : Promise.resolve({ data: null }),
    getRecentActivity(supabase, user.id, 5),
    // Player Home draws Today / Progress / Schedule, not the role-page cards
    page && !playerHome ? getRoleData(page.role, user.id) : Promise.resolve(null),
    page && page.role !== 'volunteer' && !playerHome ? getHomeCards(page.role as HomeRole, user.id, { child }).catch(() => undefined) : Promise.resolve(undefined),
  ]);
  const counts = pillarCounts(audience);
  // Players, coaches and club admins can say whether they are available for the next match
  const plays = audience.roles.includes('player') || audience.roles.includes('coach');
  // The player side of Home (next match, the pillars, Scores activity). A club admin who is not
  // also a player gets the club side only.
  const playerSide = playsCricket(audience);
  // One live fact per pillar, only on the player side of Home when the older pillar cards are shown
  const facts = playerSide && !playerHome && !cards ? await getPillarFacts(user.id, { wellness: !adultFeaturesBlocked(audience) }).catch(() => null) : null;

  const name = profile.success
    ? (profile.data.display_name || profile.data.full_name || 'You').split(' ')[0]
    : user.email?.split('@')[0] ?? 'You';
  const clubName = (club.data?.name as string | undefined) ?? 'Your club';

  // UK time, so the greeting is right whatever clock the server keeps
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }).format(new Date()));
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // Recent: the Scores ledger when there is one, otherwise matches and steps
  const recent: Array<{ id: string; title: string; amount: number }> = play.success && play.data.recent.length > 0
    ? play.data.recent.slice(0, 5).map((r) => ({ id: r.id, title: r.label, amount: r.amount }))
    : activity.map((a) => ({ id: a.id, title: a.title, amount: a.amount }));

  // Player Home: verified bookings, and fixtures only while the fixtures feature is open. Never a link to a parked page.
  let schedule: Loaded<ScheduleItem[]> = empty();
  let coachAi: 'open' | 'plan' = 'open';
  if (playerHome) {
    const todayUk = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
    const [bookings, access] = await Promise.all([loadBookings(supabase, user.id), getPaidAccess(user.id, user.email).catch(() => null)]);
    const items = mergeSchedule(bookings.state === 'ok' ? upcomingBookingItems(bookings.data, todayUk) : [], fixtureItems(fixtures as FixtureRow[], !isParked('/availability')));
    schedule = bookings.state === 'error' ? failed() : items.length ? ok(items) : empty();
    // The same paid-access check the Coach AI route makes. If it cannot be read, the row stays open and the route decides.
    coachAi = access && !access.allowed ? 'plan' : 'open';
  }
  const wellnessOpen = !adultFeaturesBlocked(audience) && !isParked('/wellness');

  // Home > Today for a player (laid out above the role cards, as in the design)
  const todayCards = page?.role === 'player' ? (
    <TodayPlayer
      userId={user.id}
      firstName={profile.success ? (profile.data.display_name || profile.data.full_name || '').trim().split(/\s+/)[0] : ''}
      schedule={schedule}
      coachAi={coachAi}
      wellnessOpen={wellnessOpen}
    />
  ) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', fontFamily: "'Inter', sans-serif" }}>
      {/* The dashboard for the role this person is using. Someone with none of the four roles gets a greeting. */}
      {page && (playerHome || roleData) ? (
        <>
          <HomeGreeting greeting={`${greeting}${name ? `, ${name}` : ''}`} role={page.role} pages={pages} />
          {page.role === 'player' ? (
            // All three views are on the page; switching between them is local, so it is instant
            <HomeTabs
              initial={segParam === 'progress' || segParam === 'schedule' ? segParam : 'today'}
              today={todayCards}
              progress={<PlayerProgress userId={user.id} />}
              schedule={<PlayerSchedule schedule={schedule} />}
            />
          ) : roleData ? (
            <>
              {todayCards}
              <RolePageView home cards={cards} page={page} pages={pages} name={name} data={roleData} tools={roleTools(page.role, audience)} />
            </>
          ) : null}
        </>
      ) : (
        <h1 style={{ fontFamily: SYNE, fontWeight: 800, fontSize: '26px', color: '#fff', margin: '4px 0 6px', letterSpacing: '-0.3px' }}>
          {greeting}, {name}
        </h1>
      )}
      {page && !playerHome && !roleData ? todayCards : null}

      {playerSide && !playerHome && !cards && <NextMatchCard fixture={fixtures[0] ?? null} clubName={clubName} canPlay={plays} />}

      {/* The four pillars: the way in to everything */}
      {playerSide && !playerHome && !cards && (<>
      <h2 style={{ fontFamily: SYNE, fontWeight: 800, fontSize: '20px', color: '#fff', margin: '8px 0 -4px', letterSpacing: '-0.01em' }}>Explore SHIFTUP</h2>
      <section aria-label="The four pillars" className="mg-bento mg-two">
        {PILLARS.filter((p) => p.key !== 'wellness' || !adultFeaturesBlocked(audience)).map((p, i) => (
          <MagicCard key={p.key} href={p.href} tint={p.from} index={i} style={{ padding: '18px', '--mg-from': p.from, '--mg-to': p.to } as CSSProperties}>
            <span aria-hidden style={{ fontSize: '26px', lineHeight: 1 }}><Glyph e={p.icon} /></span>
            <p className="mg-shine" style={{ fontFamily: SYNE, fontWeight: 800, fontSize: '20px', letterSpacing: '-0.02em', margin: '10px 0 4px' }}>{p.title}</p>
            <p style={{ ...hint, margin: 0 }}>{facts?.[p.key] ?? p.short}</p>
            <p style={{ fontSize: '12px', fontWeight: 700, color: p.from, margin: '10px 0 0' }}>
              {counts[p.key] > 0 ? `${counts[p.key]} ${counts[p.key] === 1 ? 'page' : 'pages'}` : 'On the way'}
            </p>
          </MagicCard>
        ))}
      </section>

      <section aria-label="Recent" style={{ marginTop: '6px' }}>
        <h2 style={{ fontFamily: SYNE, fontWeight: 700, fontSize: '17px', color: '#fff', margin: '0 0 6px' }}>Recent</h2>
        {recent.length === 0 ? (
          <p style={hint}>Nothing yet. Check in, play a game or mark your availability to start earning.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {recent.map((r) => (
              <li key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '14px 0', borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</span>
                <span style={{ flexShrink: 0, fontSize: '14px', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: r.amount >= 0 ? '#22C55E' : '#F87171' }}>
                  {r.amount >= 0 ? '+' : '−'}{formatScores(Math.abs(r.amount))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      </>)}
    </div>
  );
}

