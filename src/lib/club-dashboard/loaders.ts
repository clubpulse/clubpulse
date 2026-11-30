// The access layer. One loader per role, each building its view field by field from the example records (fixtures.ts).
// A loader is the only place a role's data is chosen, so this is where "each role sees only its own data" is enforced:
// the page and the components only ever receive what comes out of here. Nothing reads a production table yet.

import { AGE_GROUP_SERIES, ALERT_LOG, COACHES, EXAMPLE_CLUB, EXAMPLE_SQUAD, MEMBERSHIP, PILLAR_WEEKLY, PLAN, PLAYERS, USAGE_WEEKLY, WEEKS, type RawPlayer } from './fixtures';
import { assertAllowed } from './guard';
import { AGE_GROUPS, type AdminView, type AgeGroup, type AgeGroupCoachView, type DashboardRole, type DashboardView, type HeadCoachView, type Load, type SquadPlayerRow, type WelfareView } from './types';

const base = { exampleData: true as const, clubName: EXAMPLE_CLUB.name, asOf: EXAMPLE_CLUB.asOf };

/** An age group counts as improving when it has gained at least this many points over four weeks. */
export const IMPROVING_BY = 2;

export function loadHeadCoach(): HeadCoachView {
  const ageGroups = AGE_GROUPS.map((ageGroup) => {
    const { squadSize, series } = AGE_GROUP_SERIES[ageGroup];
    const current = series[series.length - 1];
    const change4Weeks = current - series[series.length - 5];
    return { ageGroup, squadSize, current, change4Weeks, status: change4Weeks >= IMPROVING_BY ? ('improving' as const) : ('stalling' as const) };
  });
  const coachActivity = COACHES.map((c) => ({ coach: c.label, ageGroup: c.ageGroup, sessionsReviewed: c.sessionsReviewed, drillsSet: c.drillsSet }));
  return {
    ...base,
    role: 'head_coach',
    trend: WEEKS.map((week, i) => ({ week, technique: PILLAR_WEEKLY[i].technique, wellness: PILLAR_WEEKLY[i].wellness, academy: PILLAR_WEEKLY[i].academy })),
    ageGroups,
    coachActivity,
    totals: {
      sessionsReviewed: coachActivity.reduce((n, c) => n + c.sessionsReviewed, 0),
      drillsSet: coachActivity.reduce((n, c) => n + c.drillsSet, 0),
      improving: ageGroups.filter((g) => g.status === 'improving').length,
      stalling: ageGroups.filter((g) => g.status === 'stalling').length,
    },
  };
}

const loadOf = (sessions: number): Load => (sessions >= 5 ? 'heavy' : sessions >= 3 ? 'steady' : 'light');

/** One squad only. A squad that does not exist gives an empty view, never another squad's players. */
export function loadAgeGroupCoach(ageGroup: AgeGroup = EXAMPLE_SQUAD): AgeGroupCoachView {
  const squad: RawPlayer[] = PLAYERS.filter((p) => p.ageGroup === ageGroup);
  // A low-confidence read gives no score and no work-on flag.
  const players: SquadPlayerRow[] = squad.map((p) => {
    const trusted = p.confidence !== 'low';
    return {
      label: p.label,
      score: trusted ? p.overall : null,
      confidence: p.confidence,
      availability: p.availability,
      load: loadOf(p.sessionsThisWeek),
      sessionsThisWeek: p.sessionsThisWeek,
      drillsSet: p.drillsSet,
      drillsDone: p.drillsDone,
    };
  });
  const workWith = squad
    .filter((p) => p.confidence !== 'low' && p.overall !== null && p.focus)
    .sort((a, b) => (a.overall as number) - (b.overall as number))
    .slice(0, 3)
    .map((p) => ({ label: p.label, focus: p.focus as string }));
  const scored = players.filter((p) => p.score !== null) as Array<SquadPlayerRow & { score: number }>;
  return {
    ...base,
    role: 'age_group_coach',
    ageGroup,
    squadSize: players.length,
    players,
    workWith,
    drills: { set: players.reduce((n, p) => n + p.drillsSet, 0), done: players.reduce((n, p) => n + p.drillsDone, 0) },
    availability: {
      available: players.filter((p) => p.availability === 'available').length,
      doubtful: players.filter((p) => p.availability === 'doubtful').length,
      unavailable: players.filter((p) => p.availability === 'unavailable').length,
    },
    squadAverage: scored.length ? Math.round(scored.reduce((n, p) => n + p.score, 0) / scored.length) : null,
  };
}

/** Counts and plan only. There is no person in anything this returns. */
export function loadAdmin(): AdminView {
  const last = USAGE_WEEKLY.slice(-4);
  const before = USAGE_WEEKLY.slice(0, 4);
  const peak = (rows: typeof USAGE_WEEKLY) => rows.reduce((m, r) => Math.max(m, r.activeUsers), 0);
  return {
    ...base,
    role: 'admin',
    activeUsers: { last28Days: peak(last), previous28Days: peak(before) },
    usage: USAGE_WEEKLY.map((u) => ({ week: u.week, activeUsers: u.activeUsers, sessionsAnalysed: u.sessionsAnalysed })),
    plan: { name: PLAN.name, status: PLAN.status, seatsUsed: PLAN.seatsUsed, seatsIncluded: PLAN.seatsIncluded, renews: PLAN.renews, lastInvoice: PLAN.lastInvoice },
    membership: {
      total: MEMBERSHIP.total, playing: MEMBERSHIP.playing, juniors: MEMBERSHIP.juniors, coaches: MEMBERSHIP.coaches, parents: MEMBERSHIP.parents,
      byAgeGroup: MEMBERSHIP.byAgeGroup.map((g) => ({ ageGroup: g.ageGroup, members: g.members })),
    },
  };
}

/** Welfare, consent and alerts. Takes no score, drill or technique field from the player records. */
export function loadWelfareOfficer(): WelfareView {
  const flags = PLAYERS.filter((p) => p.welfare.flag !== 'none').map((p, i) => ({
    ref: `WF-${String(i + 1).padStart(2, '0')}`,
    playerLabel: p.label,
    ageGroup: p.ageGroup,
    kind: p.welfare.flag as 'injury' | 'wellbeing',
    status: p.welfare.status,
    opened: p.welfare.opened ?? '',
    note: p.welfare.note,
  }));
  const juniors = PLAYERS.filter((p) => p.junior);
  const filming = juniors.map((p) => p.consent.filming);
  const outstanding = PLAYERS.map((p) => ({
    playerLabel: p.label,
    ageGroup: p.ageGroup,
    missing: [...(p.consent.ageVerified ? [] : ['Age verification']), ...(p.consent.guardianConsent ? [] : ['Guardian consent']), ...(p.consent.filming === 'granted' ? [] : [p.consent.filming === 'declined' ? 'Filming declined' : 'Filming consent'])],
  })).filter((o) => o.missing.length > 0);
  return {
    ...base,
    role: 'welfare_officer',
    flags,
    ageVerification: { done: PLAYERS.filter((p) => p.consent.ageVerified).length, total: PLAYERS.length },
    guardianConsent: { done: juniors.filter((p) => p.consent.guardianConsent).length, total: juniors.length },
    filmingConsent: { granted: filming.filter((f) => f === 'granted').length, pending: filming.filter((f) => f === 'pending').length, declined: filming.filter((f) => f === 'declined').length, total: juniors.length },
    outstanding,
    alertLog: ALERT_LOG.map((a) => ({ when: a.when, kind: a.kind, summary: a.summary })),
  };
}

/** The only entry point the page uses. Every view is checked against its role's rules before it leaves. */
export function loadClubDashboard(role: DashboardRole, ctx: { ageGroup?: AgeGroup } = {}): DashboardView {
  switch (role) {
    case 'head_coach': return assertAllowed(role, loadHeadCoach());
    case 'age_group_coach': return assertAllowed(role, loadAgeGroupCoach(ctx.ageGroup));
    case 'admin': return assertAllowed(role, loadAdmin());
    case 'welfare_officer': return assertAllowed(role, loadWelfareOfficer());
  }
}
