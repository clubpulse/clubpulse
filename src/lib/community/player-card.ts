// The Player Card: one profile for the Community and the Cricket CV.
//
// What a person sees about someone is the card: headline, about, role and style, standard, availability, whether they are
// open to a new club, and Career Innings (clubs played for and season stats from the Cricket CV). The words are written in
// one place and kept in step:
//   headline <-> Cricket CV tagline        about <-> Cricket CV personal statement
//   role, styles, clubs played for         are Cricket CV fields shown on the card
// The card is what Community members read. It is written only by the server, after the two-step safety check
// (moderation.ts), so unchecked words typed straight into the Cricket CV tables never show on anyone's card. A public
// Cricket CV link is allowed only for a known adult (mayShareCvPublicly), never a junior.

import { createAdminClient } from '@/lib/supabase/admin';
import { checkContent } from './moderation';
import { getViewer, no, ok, type Admin, type CommunityProfile, type Posted, type Result } from './service';
import {
  AVAILABILITY, LOOKING_FOR, STANDARDS, isAvailability, isStandard,
  type Availability, type LookingFor, type Standard,
} from './rules';
import { BATTING_STYLE_LABELS, BOWLING_STYLE_LABELS, PRIMARY_ROLE_LABELS, type BattingStyle, type BowlingStyle, type PrimaryRole } from '@/lib/types/cricket-cv';

export const MAX_HEADLINE = 80;
export const MAX_ABOUT = 400;
export const MAX_CLUBS = 200;
const MAX_CARD_TEXT = 1500;

export type CareerSeason = {
  season: number; club: string; matches: number; runs: number; wickets: number; catches: number; stumpings: number;
  highestScore: number | null; bestBowling: string | null;
};

export type PlayerCard = CommunityProfile & {
  primaryRole: PrimaryRole | null; battingStyle: BattingStyle | null; bowlingStyle: BowlingStyle | null;
  clubsPlayedFor: string; careerInnings: CareerSeason[];
};

export type PlayerCardInput = {
  headline: string; about: string; lookingFor: LookingFor[]; openToClub: boolean; standard: Standard | null; availability: Availability[];
  primaryRole: PrimaryRole | null; battingStyle: BattingStyle | null; bowlingStyle: BowlingStyle | null; clubsPlayedFor: string;
};

const oneOf = <T extends string>(options: Record<string, unknown>, v: unknown): T | null => (typeof v === 'string' && v in options ? (v as T) : null);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Reads a card's input from anything a client sent. Unknown values are dropped, never trusted. */
export function parsePlayerCard(input: unknown): PlayerCardInput {
  const v = (input ?? {}) as Record<string, unknown>;
  return {
    headline: text(v.headline, MAX_HEADLINE), about: text(v.about, MAX_ABOUT),
    lookingFor: Array.isArray(v.lookingFor) ? v.lookingFor.filter((x): x is LookingFor => (LOOKING_FOR as readonly string[]).includes(x as string)) : [],
    openToClub: v.openToClub === true,
    standard: isStandard(v.standard) ? v.standard : null,
    availability: Array.isArray(v.availability) ? v.availability.filter(isAvailability) : [],
    primaryRole: oneOf<PrimaryRole>(PRIMARY_ROLE_LABELS, v.primaryRole),
    battingStyle: oneOf<BattingStyle>(BATTING_STYLE_LABELS, v.battingStyle),
    bowlingStyle: oneOf<BowlingStyle>(BOWLING_STYLE_LABELS, v.bowlingStyle),
    clubsPlayedFor: text(v.clubsPlayedFor, MAX_CLUBS),
  };
}

type SeasonRow = { season: number; club_name: string; matches_played: number | null; runs_scored: number | null; wickets_taken: number | null; catches: number | null; stumpings: number | null; highest_score: number | null; best_bowling: string | null };

export function toCareerInnings(rows: SeasonRow[]): CareerSeason[] {
  return [...rows].sort((a, b) => b.season - a.season).slice(0, 30).map((r) => ({
    season: r.season, club: r.club_name, matches: r.matches_played ?? 0, runs: r.runs_scored ?? 0, wickets: r.wickets_taken ?? 0,
    catches: r.catches ?? 0, stumpings: r.stumpings ?? 0, highestScore: r.highest_score ?? null, bestBowling: r.best_bowling?.trim() || null,
  }));
}

async function seasonRows(admin: Admin, userId: string): Promise<SeasonRow[]> {
  const { data } = await admin.from('cv_season_stats').select('season, club_name, matches_played, runs_scored, wickets_taken, catches, stumpings, highest_score, best_bowling').eq('user_id', userId);
  return (data ?? []) as SeasonRow[];
}

/** Two-step check for words that will show on a Player Card or a public Cricket CV. */
export async function checkCardText(userId: string, parts: Array<string | null | undefined>): Promise<{ ok: true } | { ok: false; error: string }> {
  const joined = parts.map((p) => (p ?? '').trim()).filter(Boolean).join('\n');
  if (!joined) return { ok: true };
  const viewer = await getViewer(createAdminClient(), userId);
  const check = await checkContent(joined, { place: 'public', authorJunior: viewer.junior, readerJunior: true }, MAX_CARD_TEXT);
  return check.status === 'live' ? { ok: true } : { ok: false, error: check.tell };
}

/**
 * A public Cricket CV is for a known adult only. `is_known_adult` is the rule the database enforces: a date of birth
 * showing 18 or over, and no junior mark on any club membership, including one that is no longer active. Anything other
 * than a clear yes (including the function being unreachable) is a no.
 */
export async function mayShareCvPublicly(userId: string): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc('is_known_adult', { p_user: userId });
  if (error || data !== true) return false;
  return true;
}

/** Names the season a check held, so the writer can see which one to change. */
export function seasonHeldTell(season: number, tell: string): string {
  return `The ${season} season was held. ${tell}`;
}

/** Rebuilds Career Innings on the card from the Cricket CV season stats, after the caller has checked their words. */
export async function refreshCareerInnings(userId: string): Promise<void> {
  const admin = createAdminClient();
  const viewer = await getViewer(admin, userId);
  if (viewer.hold) return; // a person the Community is closed to has no card to keep
  await admin.from('community_profiles').upsert({ user_id: userId, career_innings: toCareerInnings(await seasonRows(admin, userId)), updated_at: new Date().toISOString() });
}

/** A card, only for someone the viewer may see. The cricket fields come from the server-written card, never the CV tables. */
export async function getPlayerCard(viewerId: string, subjectId: string): Promise<Result<PlayerCard>> {
  const { getProfileGuarded } = await import('./social');
  const base = await getProfileGuarded(viewerId, subjectId);
  if (!base.success) return base;
  const admin = createAdminClient();
  const { data: row } = await admin.from('community_profiles').select('primary_role, batting_style, bowling_style, clubs_played_for, career_innings').eq('user_id', subjectId).maybeSingle();
  const innings = Array.isArray(row?.career_innings) ? (row.career_innings as CareerSeason[]) : [];
  return ok({
    ...base.data,
    primaryRole: oneOf<PrimaryRole>(PRIMARY_ROLE_LABELS, row?.primary_role),
    battingStyle: oneOf<BattingStyle>(BATTING_STYLE_LABELS, row?.batting_style),
    bowlingStyle: oneOf<BowlingStyle>(BOWLING_STYLE_LABELS, row?.bowling_style),
    clubsPlayedFor: typeof row?.clubs_played_for === 'string' ? row.clubs_played_for : '',
    careerInnings: innings.slice(0, 30),
  });
}

/**
 * What the editor starts from: the saved card, and for any field the card does not have yet, what the person already wrote
 * in their Cricket CV (only they see this; it reaches other people only after they save and it passes the check).
 */
export async function getCardForEditing(userId: string): Promise<Result<PlayerCardInput & { careerInnings: CareerSeason[] }>> {
  const admin = createAdminClient();
  const [{ data: card }, { data: cv }, seasons] = await Promise.all([
    admin.from('community_profiles').select('headline, about, looking_for, open_to_club, standard, availability, primary_role, batting_style, bowling_style, clubs_played_for').eq('user_id', userId).maybeSingle(),
    admin.from('cricket_cv_profiles').select('tagline, personal_statement, primary_role, batting_style, bowling_style, clubs_played_for').eq('user_id', userId).maybeSingle(),
    seasonRows(admin, userId),
  ]);
  const pick = (a: unknown, b: unknown) => (typeof a === 'string' && a ? a : typeof b === 'string' ? b : '');
  return ok({
    ...parsePlayerCard({
      headline: pick(card?.headline, cv?.tagline), about: pick(card?.about, cv?.personal_statement),
      lookingFor: card?.looking_for ?? [], openToClub: card?.open_to_club === true, standard: card?.standard, availability: card?.availability ?? [],
      primaryRole: pick(card?.primary_role, cv?.primary_role), battingStyle: pick(card?.batting_style, cv?.batting_style),
      bowlingStyle: pick(card?.bowling_style, cv?.bowling_style), clubsPlayedFor: pick(card?.clubs_played_for, cv?.clubs_played_for),
    }),
    careerInnings: toCareerInnings(seasons),
  });
}

/** The Cricket CV words and fields a card write keeps in step. */
function cvFields(c: PlayerCardInput) {
  return {
    tagline: c.headline || null, personal_statement: c.about || null, primary_role: c.primaryRole, batting_style: c.battingStyle,
    bowling_style: c.bowlingStyle, clubs_played_for: c.clubsPlayedFor || null,
  };
}

/**
 * Saves the Player Card. Headline, about and clubs played for are checked together (rules, then AI). Existing seasons
 * are left out of that check: a season is checked on its own write, which says which season was held. If the check
 * holds the card, nothing is saved. The Cricket CV is kept in step so there is one set of words.
 */
export async function savePlayerCard(userId: string, input: unknown): Promise<Result<Posted>> {
  const admin = createAdminClient();
  const viewer = await getViewer(admin, userId);
  if (viewer.hold) return no(viewer.hold);
  // An older app sends only the Community fields. Anything not sent keeps its saved value, so it is never wiped.
  const sent = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const current = await getCardForEditing(userId);
  const card = parsePlayerCard({ ...(current.success ? current.data : {}), ...sent });
  const seasons = await seasonRows(admin, userId);
  const verdict = await checkCardText(userId, [card.headline, card.about, card.clubsPlayedFor]);
  if (!verdict.ok) return ok({ status: 'held', tell: verdict.error });
  const now = new Date().toISOString();
  const { error } = await admin.from('community_profiles').upsert({
    user_id: userId, headline: card.headline || null, about: card.about || null, looking_for: card.lookingFor, open_to_club: card.openToClub,
    standard: card.standard, availability: card.availability, primary_role: card.primaryRole, batting_style: card.battingStyle,
    bowling_style: card.bowlingStyle, clubs_played_for: card.clubsPlayedFor || null, career_innings: toCareerInnings(seasons), updated_at: now,
  });
  if (error) return no('Could not save your Player Card.');
  await admin.from('cricket_cv_profiles').upsert({ user_id: userId, ...cvFields(card), updated_at: now }, { onConflict: 'user_id' });
  return ok({ status: 'live', tell: null });
}

/**
 * The Cricket CV editor saved words that are on the card too (already checked there). Copies them across so the card and
 * the CV never disagree. Does nothing for a person the Community is closed to.
 */
export async function mirrorCvToCard(userId: string, cv: Record<string, unknown>): Promise<void> {
  const admin = createAdminClient();
  const viewer = await getViewer(admin, userId);
  if (viewer.hold) return;
  const patch: Record<string, unknown> = {};
  if ('tagline' in cv) patch.headline = text(cv.tagline, MAX_HEADLINE) || null;
  if ('personal_statement' in cv) patch.about = text(cv.personal_statement, MAX_ABOUT) || null;
  if ('primary_role' in cv) patch.primary_role = oneOf<PrimaryRole>(PRIMARY_ROLE_LABELS, cv.primary_role);
  if ('batting_style' in cv) patch.batting_style = oneOf<BattingStyle>(BATTING_STYLE_LABELS, cv.batting_style);
  if ('bowling_style' in cv) patch.bowling_style = oneOf<BowlingStyle>(BOWLING_STYLE_LABELS, cv.bowling_style);
  if ('clubs_played_for' in cv) patch.clubs_played_for = text(cv.clubs_played_for, MAX_CLUBS) || null;
  if (Object.keys(patch).length === 0) return;
  await admin.from('community_profiles').upsert({ user_id: userId, ...patch, updated_at: new Date().toISOString() });
}

// ── Seasons, for the phone ──────────────────────────────────────────────────────────────────────────────────────────
// The website adds seasons through the Cricket CV page. The phone uses these, with the same check: a season's club name
// and best bowling go through the two-step check on their own, and a held word saves nothing and names the season.

export type SeasonInput = { id?: string; season: number; club: string; matches: number; runs: number; wickets: number; catches: number; stumpings: number; highestScore: number | null; bestBowling: string };
export type SeasonRowOut = CareerSeason & { id: string };

const whole = (v: unknown, max: number): number | null => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN; return Number.isInteger(n) && n >= 0 && n <= max ? n : null; };

/** Reads a season from anything a client sent, or says what is wrong with it. */
export function parseSeason(input: unknown): { ok: true; value: SeasonInput } | { ok: false; error: string } {
  const v = (input ?? {}) as Record<string, unknown>;
  const thisYear = new Date().getUTCFullYear();
  const season = whole(v.season, thisYear + 1);
  if (season === null || season < 1950) return { ok: false, error: 'Add the year of the season, for example ' + thisYear + '.' };
  const club = text(v.club, 80);
  if (!club) return { ok: false, error: 'Add the club you played for.' };
  const counts = { matches: whole(v.matches ?? 0, 999), runs: whole(v.runs ?? 0, 99999), wickets: whole(v.wickets ?? 0, 999), catches: whole(v.catches ?? 0, 999), stumpings: whole(v.stumpings ?? 0, 999) };
  if (Object.values(counts).some((n) => n === null)) return { ok: false, error: 'Matches, runs, wickets, catches and stumpings must be whole numbers.' };
  const hs = v.highestScore === null || v.highestScore === undefined || v.highestScore === '' ? null : whole(v.highestScore, 999);
  if (v.highestScore !== null && v.highestScore !== undefined && v.highestScore !== '' && hs === null) return { ok: false, error: 'Highest score must be a whole number.' };
  const bestBowling = text(v.bestBowling, 12);
  if (bestBowling && !/^\d{1,2}\/\d{1,3}$/.test(bestBowling)) return { ok: false, error: 'Best bowling looks like 3/24.' };
  return { ok: true, value: { ...(typeof v.id === 'string' ? { id: v.id } : {}), season, club, ...(counts as { matches: number; runs: number; wickets: number; catches: number; stumpings: number }), highestScore: hs, bestBowling } };
}

export async function listSeasons(userId: string): Promise<Result<SeasonRowOut[]>> {
  const admin = createAdminClient();
  const hold = (await getViewer(admin, userId)).hold;
  if (hold) return no(hold);
  const { data } = await admin.from('cv_season_stats').select('id, season, club_name, matches_played, runs_scored, wickets_taken, catches, stumpings, highest_score, best_bowling').eq('user_id', userId);
  const rows = (data ?? []) as Array<SeasonRow & { id: string }>;
  const careers = toCareerInnings(rows);
  // toCareerInnings sorts, so match ids back by season and club
  return ok(careers.map((c) => ({ ...c, id: rows.find((r) => r.season === c.season && r.club_name === c.club)?.id ?? '' })));
}

/** Adds a season, or changes one of yours when an id is sent. */
export async function saveSeason(userId: string, input: unknown): Promise<Result<Posted>> {
  const parsed = parseSeason(input);
  if (!parsed.ok) return no(parsed.error);
  const s = parsed.value;
  const admin = createAdminClient();
  const hold = (await getViewer(admin, userId)).hold;
  if (hold) return no(hold);
  const verdict = await checkCardText(userId, [s.club, s.bestBowling]);
  if (!verdict.ok) return ok({ status: 'held', tell: seasonHeldTell(s.season, verdict.error) });
  const row = { season: s.season, club_name: s.club, matches_played: s.matches, runs_scored: s.runs, wickets_taken: s.wickets, catches: s.catches, stumpings: s.stumpings, highest_score: s.highestScore, best_bowling: s.bestBowling || null };
  if (s.id) {
    const { data: mine } = await admin.from('cv_season_stats').select('id').eq('id', s.id).eq('user_id', userId).maybeSingle();
    if (!mine) return no('Season not found.');
    const { error } = await admin.from('cv_season_stats').update(row).eq('id', s.id).eq('user_id', userId);
    if (error) return no(error.code === '23505' ? 'You already have that club for that season.' : 'Could not save this season.');
  } else {
    const { error } = await admin.from('cv_season_stats').insert({ ...row, user_id: userId });
    if (error) return no(error.code === '23505' ? 'You already have that club for that season.' : 'Could not save this season.');
  }
  await refreshCareerInnings(userId);
  return ok({ status: 'live', tell: null });
}

export async function deleteSeason(userId: string, id: unknown): Promise<Result<{ deleted: true }>> {
  if (typeof id !== 'string' || !id) return no('Season not found.');
  const admin = createAdminClient();
  const hold = (await getViewer(admin, userId)).hold;
  if (hold) return no(hold);
  const { error } = await admin.from('cv_season_stats').delete().eq('id', id).eq('user_id', userId);
  if (error) return no('Could not delete this season.');
  await refreshCareerInnings(userId);
  return ok({ deleted: true });
}

export { AVAILABILITY, STANDARDS };
