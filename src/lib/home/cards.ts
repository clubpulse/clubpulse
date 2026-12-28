/* eslint-disable @typescript-eslint/no-explicit-any */
// The four Home cards for each role (launch structure). Exactly four, in this order, worded as agreed. Each card is
// real data when there is some and an honest empty state when there is not: nothing here invents a number.
//
// The builders are pure so they can be tested. The loaders (below) read for the signed-in person only.
import { adultFeatureAccess } from '@/lib/safeguarding/adult-features';
import { oneFixOf } from '@/lib/coach/simple-read';
import { createAdminClient } from '@/lib/supabase/admin';
import { ukToday } from '@/lib/utils/uk-date';
import { launchSummaryFor, weekStartOf } from '@/lib/scores/launch';
import { accountLockFor, underEighteenLockEnabled } from '@/lib/account/lock';
import { getMyCoachingRequests } from '@/lib/actions/coaching';
import { getAdminClubIds, listApprovals } from '@/lib/mobile/club-data';
import type { PageRole } from '@/lib/nav/role-pages';

export type HomeCard = {
  key: string;
  title: string;
  /** The one thing to read first: a figure or a short phrase */
  headline: string;
  detail: string;
  href: string;
  cta: string;
  /** True when there is nothing to show yet (the card says so plainly) */
  empty: boolean;
};

export type HomeRole = Exclude<PageRole, 'volunteer'>;

/** The card titles, in order, per role. Tests hold these to the agreed wording. */
export const HOME_CARD_TITLES: Record<HomeRole, string[]> = {
  player: ['Next step', 'My score this week', 'Latest fix', 'Daily check-in'],
  coach: ['Next session', 'Clips waiting for review', 'Student messages'],
  parent: ['My children', 'Child\'s week', 'Alerts', 'Report a concern'],
  admin: ['Club progress', 'Players needing attention', 'Pending invites and consents', 'Safeguarding queue'],
};

const card = (key: string, title: string, headline: string, detail: string, href: string, cta: string, empty = false): HomeCard => ({ key, title, headline, detail, href, cta, empty });
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const sentence = (text: string, max = 110) => { const s = text.trim().split(/(?<=[.!?])\s/)[0] ?? ''; return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s; };

// ── Player ───────────────────────────────────────────────────────────────────

export type PlayerInput = {
  checkedInToday: boolean;
  clipToday: boolean;
  weekly: number; personalBest: number; isPersonalBest: boolean; season: number;
  latestMark: number | null; latestFix: string | null; latestAt: string | null;
};

/** Today's one action: film a clip, then the plan. The daily check-in has its own card, so it is never the next step. */
export function nextStep(i: Pick<PlayerInput, 'clipToday'>): { title: string; href: string; detail: string } {
  if (!i.clipToday) return { title: 'Film a clip', href: '/analyse', detail: 'Get one clear thing to fix.' };
  return { title: 'Do today\'s drill', href: '/academy/plan', detail: 'Your plan is waiting in Academy.' };
}

export function playerCards(i: PlayerInput): HomeCard[] {
  const step = nextStep(i);
  return [
    card('next', 'Next step', step.title, step.detail, step.href, 'Start'),
    card('score', 'My score this week', i.weekly > 0 ? `${i.weekly}` : 'Nothing yet',
      i.weekly > 0 ? `${i.isPersonalBest ? 'A personal best week. ' : ''}Best week so far: ${i.personalBest}. Season total: ${i.season}.` : 'Do your daily Scores check-in or finish a lesson to start your week. It resets every Monday.',
      '/launch-scores', 'See my Scores', i.weekly === 0),
    card('fix', 'Latest fix', i.latestMark !== null ? `${i.latestMark}/100` : 'No clip yet',
      i.latestFix ? sentence(i.latestFix) : i.latestMark !== null ? 'Your last clip was marked.' : 'Film a shot or a delivery to get your first fix.',
      i.latestMark !== null ? '/coaching-history' : '/analyse', i.latestMark !== null ? 'See my progress' : 'Analyse my technique', i.latestMark === null),
    card('checkin', 'Daily check-in', i.checkedInToday ? 'Done today' : 'How are you today?',
      i.checkedInToday ? 'Nice. Come back tomorrow to keep going.' : 'Sleep, mood and soreness, in one minute.', '/wellness', i.checkedInToday ? 'See my check-ins' : 'Check in'),
  ];
}

// ── Coach ────────────────────────────────────────────────────────────────────

export type CoachInput = { nextSession: { title: string; when: string; status: string } | null; awaitingClips?: number };

/** Waiting clips are students with a session who have not yet had a first clip analysed. Messages have no count, so that card says where to look. */
export function coachCards(i: CoachInput): HomeCard[] {
  return [
    i.nextSession
      ? card('session', 'Next session', i.nextSession.title, `${i.nextSession.when} · ${i.nextSession.status}`, '/coaching?tab=coach', 'Open my sessions')
      : card('session', 'Next session', 'No session booked', 'Offer a session and your players can book it.', '/coaching?tab=coach', 'Offer a session', true),
    (i.awaitingClips ?? 0) > 0
      ? card('clips', 'Clips waiting for review', `${i.awaitingClips}`, `${plural(i.awaitingClips!, 'student is', 'students are')} waiting on a first clip.`, '/analyse?reviews=1', 'Open Student Clips')
      : card('clips', 'Clips waiting for review', 'None waiting', 'Students who still need to share a first clip show here.', '/analyse?reviews=1', 'Open Student Clips', true),
    card('messages', 'Student messages', 'Open Messages', 'Replies and requests from your students arrive in Messages.', '/community/notifications', 'Open Messages', true),
  ];
}

// ── Parent ───────────────────────────────────────────────────────────────────

export type ParentChild = { id: string; name: string };
export type ParentInput = {
  children: ParentChild[];
  selected: (ParentChild & { weekly: number; drills: number; locked: boolean; consentWithdrawn: boolean }) | null;
};

export function parentCards(i: ParentInput): HomeCard[] {
  const kids = i.children;
  const s = i.selected;
  return [
    kids.length === 0
      ? card('children', 'My children', 'No child linked', 'Add your child (name and date of birth, up to 3) and they get an invite to set up.', '/parent/juniors/new', 'Add a child', true)
      : card('children', 'My children', plural(kids.length, 'child', 'children'), kids.map((k) => k.name).join(', '), kids.length > 1 ? '/parent/juniors' : '/parent/progress', kids.length > 1 ? 'See my juniors' : 'See progress'),
    s
      ? card('week', 'Child\'s week', `${s.weekly} Scores`, `${s.name}: ${plural(s.drills, 'drill', 'drills')} this week.`, '/parent/progress', 'See progress')
      : card('week', 'Child\'s week', 'Nothing yet', 'Score and drills appear once a child is linked.', '/parent/progress', 'See progress', true),
    s && (s.locked || s.consentWithdrawn)
      ? card('alerts', 'Alerts', s.consentWithdrawn ? 'Consent paused' : 'Waiting for your consent', `${s.name}'s account is locked${s.consentWithdrawn ? ' while consent is paused' : ' until you say yes'}.`, '/parent/safety', 'Open consent settings')
      : card('alerts', 'Alerts', 'No alerts', 'Consent and account alerts show here.', '/parent/safety', 'Open consent settings', true),
    card('concern', 'Report a concern', 'Worried about something?', 'Tell the safeguarding lead. If a child is in immediate danger, call 999.', '/parent/concern', 'Report a concern'),
  ];
}

// ── Club admin ───────────────────────────────────────────────────────────────

export type AdminInput = {
  players: number; activeThisWeek: number; inactive7d: number;
  pendingApprovals: number; openIncidents: number;
};

export function adminCards(i: AdminInput): HomeCard[] {
  return [
    i.players > 0
      ? card('progress', 'Club progress', `${i.activeThisWeek} of ${i.players} active`, 'Players who earned Scores this week.', '/admin/club/members', 'See every player')
      : card('progress', 'Club progress', 'No players yet', 'Invite your coaches and players to get started.', '/admin/club/members', 'Invite people', true),
    card('attention', 'Players needing attention', i.inactive7d > 0 ? plural(i.inactive7d, 'player', 'players') : 'No one right now',
      'No activity for 7 days. Low readiness and heavy workload join this list when that data exists.', '/admin/club/members', 'Open members', i.inactive7d === 0),
    card('pending', 'Pending invites and consents', i.pendingApprovals > 0 ? `${i.pendingApprovals} waiting` : 'Nothing waiting', 'Parent links and coach approvals to look at. Under-18s are not active until a parent consents.', '/admin/club/members', 'Review', i.pendingApprovals === 0),
    card('safeguarding', 'Safeguarding queue', i.openIncidents > 0 ? `${i.openIncidents} open` : 'Nothing open', 'The safeguarding lead reviews each one. Serious cases go to SHIFTUP and the county welfare officer.', '/admin/club/safeguarding', 'Open the queue', i.openIncidents === 0),
  ];
}

// ── Loaders ──────────────────────────────────────────────────────────────────

type Admin = ReturnType<typeof createAdminClient>;
const safe = async (p: PromiseLike<any>, fallback: any): Promise<any> => { try { return await p; } catch { return fallback; } };

async function loadPlayer(admin: Admin, userId: string): Promise<PlayerInput> {
  const today = ukToday();
  const [ready, clips, latest, summary] = await Promise.all([
    safe(Promise.resolve(admin.from('wellness_readiness').select('id').eq('user_id', userId).eq('check_date', today).limit(1)), { data: [] as any[] }),
    safe(Promise.resolve(admin.from('analysis_results').select('id').eq('user_id', userId).gte('created_at', `${today}T00:00:00Z`).limit(1)), { data: [] as any[] }),
    safe(Promise.resolve(admin.from('analysis_results').select('created_at, coaching_paragraph, result_json').eq('user_id', userId).order('created_at', { ascending: false }).limit(1)), { data: [] as any[] }),
    safe(launchSummaryFor(userId), { weekly: 0, season: 0, personalBest: 0, isPersonalBest: false }),
  ]);
  const row = ((latest.data ?? [])[0] ?? null) as { created_at: string; coaching_paragraph: string | null; result_json: { overall?: number } | null } | null;
  return {
    checkedInToday: ((ready.data ?? []) as unknown[]).length > 0,
    clipToday: ((clips.data ?? []) as unknown[]).length > 0,
    ...summary,
    latestMark: typeof row?.result_json?.overall === 'number' ? Math.round(row.result_json.overall) : null,
    // The plain one-sentence fix saved with the clip (new read, older fix card, or the first sentence of an old paragraph)
    latestFix: row ? oneFixOf(row) : null,
    latestAt: row?.created_at ?? null,
  };
}

async function countAwaitingClips(admin: Admin, coachId: string): Promise<number> {
  const { data: bookings } = await admin.from('coaching_bookings').select('player_user_id').eq('coach_user_id', coachId).neq('status', 'cancelled');
  const ids = [...new Set(((bookings ?? []) as Array<{ player_user_id: string }>).map((b) => b.player_user_id))];
  if (!ids.length) return 0;
  const { data: marks } = await admin.from('analysis_results').select('user_id').in('user_id', ids);
  const marked = new Set(((marks ?? []) as Array<{ user_id: string }>).map((m) => m.user_id));
  return ids.filter((id) => !marked.has(id)).length;
}

async function loadCoach(admin: Admin, userId: string): Promise<CoachInput> {
  const requests = (await safe(getMyCoachingRequests(), { success: false, error: '' })) as Awaited<ReturnType<typeof getMyCoachingRequests>>;
  const today = ukToday();
  const upcoming = (requests.success ? requests.data : []).filter((b) => (b.status === 'pending' || b.status === 'confirmed') && b.session_date >= today)
    .sort((a, b) => `${a.session_date}${a.session_time ?? ''}`.localeCompare(`${b.session_date}${b.session_time ?? ''}`))[0];
  const awaitingClips = await safe(countAwaitingClips(admin, userId), 0) as number;
  if (!upcoming) return { nextSession: null, awaitingClips };
  const d = new Date(`${upcoming.session_date.slice(0, 10)}T12:00:00Z`);
  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d);
  return { nextSession: { title: upcoming.listing?.title ?? 'Coaching session', when: [day, upcoming.session_time?.slice(0, 5)].filter(Boolean).join(' '), status: upcoming.status === 'pending' ? 'to confirm' : 'confirmed' }, awaitingClips };
}

async function loadParent(admin: Admin, userId: string, asked: string | null): Promise<ParentInput> {
  const { data: links } = await safe(Promise.resolve(admin.from('parent_child_links').select('child_profiles ( id, first_name, last_name, linked_user_id )').eq('parent_id', userId).not('verified_at', 'is', null)), { data: [] as any[] });
  const kids = ((links ?? []) as Array<{ child_profiles: unknown }>).flatMap((l) => (Array.isArray(l.child_profiles) ? l.child_profiles : [l.child_profiles]))
    .filter(Boolean) as Array<{ id: string; first_name: string; last_name: string | null; linked_user_id: string | null }>;
  const children = kids.slice(0, 3).map((k) => ({ id: k.id, name: [k.first_name, k.last_name?.slice(0, 1) ? `${k.last_name.slice(0, 1)}.` : ''].join(' ').trim() }));
  const chosen = kids.find((k) => k.id === asked) ?? kids[0];
  if (!chosen) return { children, selected: null };
  const base = children.find((c) => c.id === chosen.id)!;
  // No account yet. That only counts as waiting while the under-18 lock is on; with it off the alert would never clear.
  if (!chosen.linked_user_id) return { children, selected: { ...base, weekly: 0, drills: 0, locked: underEighteenLockEnabled(), consentWithdrawn: false } };
  const week = weekStartOf(ukToday());
  const [summary, drills, lock] = await Promise.all([
    safe(launchSummaryFor(chosen.linked_user_id), { weekly: 0, season: 0, personalBest: 0, isPersonalBest: false }),
    safe(Promise.resolve(admin.from('scores_ledger').select('id').eq('user_id', chosen.linked_user_id).eq('source', 'launch_drill').gte('created_at', `${week}T00:00:00Z`)), { data: [] as any[] }),
    safe(accountLockFor(admin, chosen.linked_user_id), { locked: false, reason: null, junior: true, message: null }),
  ]);
  // The lock is a launch rule: with its flag off nothing is called locked
  const locked = underEighteenLockEnabled() && lock.locked;
  return { children, selected: { ...base, weekly: summary.weekly, drills: ((drills.data ?? []) as unknown[]).length, locked, consentWithdrawn: locked && lock.reason === 'consent_withdrawn' } };
}

async function loadAdmin(admin: Admin, userId: string): Promise<AdminInput> {
  const clubIds = await safe(getAdminClubIds(userId), [] as string[]);
  if (clubIds.length === 0) return { players: 0, activeThisWeek: 0, inactive7d: 0, pendingApprovals: 0, openIncidents: 0 };
  const today = ukToday();
  const weekStart = `${weekStartOf(today)}T00:00:00Z`;
  const sevenDays = new Date(Date.now() - 7 * 86400000).toISOString();
  const { data: members } = await safe(Promise.resolve(admin.from('club_members').select('user_id').in('club_id', clubIds).eq('is_active', true)), { data: [] as any[] });
  const ids = [...new Set(((members ?? []) as Array<{ user_id: string }>).map((m) => m.user_id))];
  const [{ data: ledger }, approvals, incidents] = await Promise.all([
    ids.length ? safe(Promise.resolve(admin.from('scores_ledger').select('user_id, created_at').in('user_id', ids).gte('created_at', sevenDays)), { data: [] as any[] }) : Promise.resolve({ data: [] as any[] }),
    safe(listApprovals(userId), []),
    safe(Promise.resolve(admin.from('safeguarding_incidents').select('id').in('club_id', clubIds).in('status', ['reported', 'under_review', 'escalated'])), { data: [] as any[] }),
  ]);
  const rows = (ledger ?? []) as Array<{ user_id: string; created_at: string }>;
  const active7 = new Set(rows.map((r) => r.user_id));
  const activeWeek = new Set(rows.filter((r) => r.created_at >= weekStart).map((r) => r.user_id));
  return { players: ids.length, activeThisWeek: activeWeek.size, inactive7d: ids.filter((id) => !active7.has(id)).length, pendingApprovals: approvals.length, openIncidents: ((incidents.data ?? []) as unknown[]).length };
}

/** A parent's linked children (up to three), for the child switcher on Home. Empty for anyone else. */
export async function getParentChildren(userId: string): Promise<ParentChild[]> {
  const admin = createAdminClient();
  const { data: links } = await safe(Promise.resolve(admin.from('parent_child_links').select('child_profiles ( id, first_name, last_name )').eq('parent_id', userId).not('verified_at', 'is', null)), { data: [] as any[] });
  const kids = ((links ?? []) as Array<{ child_profiles: unknown }>).flatMap((l) => (Array.isArray(l.child_profiles) ? l.child_profiles : [l.child_profiles]))
    .filter(Boolean) as Array<{ id: string; first_name: string; last_name: string | null }>;
  return kids.slice(0, 3).map((k) => ({ id: k.id, name: [k.first_name, k.last_name?.slice(0, 1) ? `${k.last_name.slice(0, 1)}.` : ''].join(' ').trim() }));
}

/** The four cards for this role, for this person. Never throws: a failed read shows that card's empty state. */
export async function getHomeCards(role: HomeRole, userId: string, options: { child?: string | null } = {}): Promise<HomeCard[]> {
  const admin = createAdminClient();
  switch (role) {
    case 'player': {
      // The daily check-in is Wellness. Someone not eligible for Wellness is not offered it (the page refuses them anyway).
      const [input, access] = await Promise.all([loadPlayer(admin, userId), adultFeatureAccess(userId)]);
      const cards = playerCards(access.eligible ? input : { ...input, checkedInToday: false });
      return access.eligible ? cards : cards.filter((c) => c.key !== 'checkin');
    }
    case 'coach': return coachCards(await loadCoach(admin, userId));
    case 'parent': return parentCards(await loadParent(admin, userId, options.child ?? null));
    case 'admin': return adminCards(await loadAdmin(admin, userId));
  }
}
