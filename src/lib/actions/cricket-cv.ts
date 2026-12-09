'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { BATTING_STYLE_LABELS, BOWLING_STYLE_LABELS, PRIMARY_ROLE_LABELS } from '@/lib/types/cricket-cv';
import { requireUser } from '@/lib/auth/server';
import type { ActionResult } from '@/lib/types/action';
import type { CricketCVProfile, CVSeasonStats, FullCricketCV } from '@/lib/types/cricket-cv';
import { checkCardText, mayShareCvPublicly, mirrorCvToCard, refreshCareerInnings, seasonHeldTell } from '@/lib/community/player-card';

// Writes to the Cricket CV tables go through the server, after requireUser and the two-step check, using the service role:
// signed-in users have no insert, update or delete rights on cricket_cv_profiles or cv_season_stats (migration
// 20261209000001). So each write names exactly the fields it accepts and the owner comes from the session, never the input.
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) || null : null);
const pick = (labels: Record<string, string>, v: unknown) => (typeof v === 'string' && v in labels ? v : null);
const int = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null);
const dec = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v * 100) / 100 : null);

function cvProfileFields(d: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const set = (k: string, v: unknown) => { if (k in d) out[k] = v; };
  set('display_name', str(d.display_name, 80)); set('tagline', str(d.tagline, 200)); set('personal_statement', str(d.personal_statement, 1000));
  set('highest_level', str(d.highest_level, 80)); set('clubs_played_for', str(d.clubs_played_for, 200));
  set('avatar_url', typeof d.avatar_url === 'string' && /^https:\/\//.test(d.avatar_url) ? d.avatar_url.slice(0, 500) : null);
  set('date_of_birth_year', int(d.date_of_birth_year, 1900, new Date().getUTCFullYear()));
  set('years_playing', int(d.years_playing, 0, 100));
  set('primary_role', pick(PRIMARY_ROLE_LABELS, d.primary_role)); set('batting_style', pick(BATTING_STYLE_LABELS, d.batting_style)); set('bowling_style', pick(BOWLING_STYLE_LABELS, d.bowling_style));
  for (const k of ['show_badges', 'show_qualifications', 'show_scores_balance']) if (k in d) out[k] = d[k] === true;
  return out;
}

const NOT_FOR_JUNIORS = 'A public Cricket CV link is for adults only. Your Player Card is still shared inside the Community.';

// ---------------------------------------------------------------------------
// Read: current user's full CV
// ---------------------------------------------------------------------------
export async function getMyCricketCV(): Promise<ActionResult<FullCricketCV>> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: profile, error: profileErr } = await supabase
    .from('cricket_cv_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profileErr) return { success: false, error: profileErr.message };

  const { data: seasonStats } = await supabase
    .from('cv_season_stats')
    .select('*')
    .eq('user_id', user.id)
    .order('season', { ascending: false });

  // Badges (table may not exist yet)
  let badges: FullCricketCV['badges'] = [];
  try {
    const { data } = await supabase
      .from('player_badges')
      .select('awarded_at, badges(name, emoji, rarity)')
      .eq('user_id', user.id);
    if (data) {
      badges = (data as unknown as Array<{ awarded_at: string; badges: { name: string; emoji: string; rarity: string } | null }>).map((r) => ({
        name: r.badges?.name ?? '',
        emoji: r.badges?.emoji ?? '',
        rarity: r.badges?.rarity ?? '',
        awarded_at: r.awarded_at,
      }));
    }
  } catch {
    // badges feature not yet live
  }

  // Qualifications (table may not exist yet)
  let qualifications: FullCricketCV['qualifications'] = [];
  try {
    const { data } = await supabase
      .from('member_qualifications')
      .select('completed_date, is_verified, ecb_course_types(name, category)')
      .eq('user_id', user.id);
    if (data) {
      qualifications = (data as unknown as Array<{ completed_date: string; is_verified: boolean; ecb_course_types: { name: string; category: string } | null }>).map((r) => ({
        name: r.ecb_course_types?.name ?? '',
        category: r.ecb_course_types?.category ?? '',
        completed_date: r.completed_date,
        is_verified: r.is_verified,
      }));
    }
  } catch {
    // ECB courses feature not yet live
  }

  // Current club
  const { data: membership } = await supabase
    .from('club_members')
    .select('clubs(name)')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();
  const currentClub = (membership as { clubs: { name: string } | null } | null)?.clubs?.name;

  return {
    success: true,
    data: {
      profile: profile ?? ({
        id: '',
        user_id: user.id,
        is_public: false,
        show_badges: true,
        show_qualifications: true,
        show_scores_balance: false,
        updated_at: new Date().toISOString(),
      } as CricketCVProfile),
      seasonStats: (seasonStats ?? []) as CVSeasonStats[],
      badges,
      qualifications,
      currentClub: currentClub ?? undefined,
    },
  };
}

// ---------------------------------------------------------------------------
// Write: upsert profile
// ---------------------------------------------------------------------------
export async function upsertCVProfile(
  data: Partial<Omit<CricketCVProfile, 'id' | 'user_id' | 'share_slug' | 'updated_at'>>
): Promise<ActionResult<CricketCVProfile>> {
  const user = await requireUser();
  const supabase = createAdminClient();

  // Words on a Cricket CV can be shared publicly, so they pass the same two-step check as the Player Card
  const verdict = await checkCardText(user.id, [data.display_name, data.tagline, data.personal_statement, data.highest_level, data.clubs_played_for]);
  if (!verdict.ok) return { success: false, error: verdict.error };
  // Only these fields are accepted. The share settings (is_public, share_slug) are changed only by togglePublic, which checks age.
  const safe = cvProfileFields(data as Record<string, unknown>);

  const { data: updated, error } = await supabase
    .from('cricket_cv_profiles')
    .upsert(
      { ...safe, user_id: user.id, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  await mirrorCvToCard(user.id, safe);
  return { success: true, data: updated as CricketCVProfile };
}

// ---------------------------------------------------------------------------
// Write: toggle public — auto-generate slug on first publish
// ---------------------------------------------------------------------------
export async function togglePublic(isPublic: boolean): Promise<ActionResult<CricketCVProfile>> {
  const user = await requireUser();
  const supabase = createAdminClient();

  // Turning a link off is always allowed. Turning one on needs a known adult: never a junior, never an unknown age.
  if (isPublic && !(await mayShareCvPublicly(user.id))) return { success: false, error: NOT_FOR_JUNIORS };

  // Fetch current profile to check if slug already exists
  const { data: existing } = await supabase
    .from('cricket_cv_profiles')
    .select('share_slug, display_name')
    .eq('user_id', user.id)
    .maybeSingle();

  let shareSlug = existing?.share_slug;

  if (isPublic && !shareSlug) {
    const displayName = (existing as { display_name?: string } | null)?.display_name ?? `player-${user.id.slice(0, 8)}`;
    const { data: slugData, error: slugErr } = await supabase.rpc('generate_cv_slug', {
      p_display_name: displayName,
    });
    if (slugErr) return { success: false, error: slugErr.message };
    shareSlug = slugData as string;
  }

  const { data: updated, error } = await supabase
    .from('cricket_cv_profiles')
    .upsert(
      {
        user_id: user.id,
        is_public: isPublic,
        share_slug: shareSlug,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  // The database turns a public link off for anyone who is not a known adult, without returning an error. Say so here,
  // rather than telling them the link is on when the saved row is still private.
  const saved = updated as CricketCVProfile | null;
  if (isPublic && saved?.is_public === false) return { success: false, error: NOT_FOR_JUNIORS };
  return { success: true, data: saved as CricketCVProfile };
}

// ---------------------------------------------------------------------------
// Season stats CRUD
// ---------------------------------------------------------------------------
export async function addSeasonStats(
  data: Omit<CVSeasonStats, 'id' | 'user_id'>
): Promise<ActionResult<CVSeasonStats>> {
  const user = await requireUser();
  const supabase = createAdminClient();

  const verdict = await checkCardText(user.id, [data.club_name, data.best_bowling]);
  if (!verdict.ok) {
    const year = Number.isInteger(data.season) ? data.season : null;
    return { success: false, error: year === null ? verdict.error : seasonHeldTell(year, verdict.error) };
  }
  const season = int(data.season, 1950, new Date().getUTCFullYear() + 1);
  const club = str(data.club_name, 80);
  if (season === null || !club) return { success: false, error: 'Add the year and the club.' };
  const row = {
    user_id: user.id, season, club_name: club,
    matches_played: int(data.matches_played, 0, 999) ?? 0, runs_scored: int(data.runs_scored, 0, 99999) ?? 0, wickets_taken: int(data.wickets_taken, 0, 999) ?? 0,
    catches: int(data.catches, 0, 999) ?? 0, stumpings: int(data.stumpings, 0, 999) ?? 0, batting_average: dec(data.batting_average, 999), bowling_average: dec(data.bowling_average, 999),
    highest_score: int(data.highest_score, 0, 999), best_bowling: str(data.best_bowling, 12),
  };

  const { data: inserted, error } = await supabase
    .from('cv_season_stats')
    .insert(row)
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  await refreshCareerInnings(user.id);
  return { success: true, data: inserted as CVSeasonStats };
}

export async function deleteSeasonStats(id: string): Promise<ActionResult<null>> {
  const user = await requireUser();
  const supabase = createAdminClient();

  const { error } = await supabase
    .from('cv_season_stats')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { success: false, error: error.message };
  await refreshCareerInnings(user.id);
  return { success: true, data: null };
}

// ---------------------------------------------------------------------------
// Public CV fetch (no auth required)
// ---------------------------------------------------------------------------
export async function getPublicCV(slug: string): Promise<ActionResult<FullCricketCV>> {
  // Use anon client — RLS policies handle access
  const supabase = await createClient();

  const { data: profile, error } = await supabase
    .from('cricket_cv_profiles')
    .select('*')
    .eq('share_slug', slug)
    .eq('is_public', true)
    .maybeSingle();

  if (error) return { success: false, error: error.message };
  if (!profile) return { success: false, error: 'not_found' };

  const cvProfile = profile as CricketCVProfile;

  // A public link never shows a junior, or anyone whose age is not known, whatever the stored flag says
  if (!(await mayShareCvPublicly(cvProfile.user_id))) return { success: false, error: 'not_found' };

  const { data: seasonStats } = await supabase
    .from('cv_season_stats')
    .select('*')
    .eq('user_id', cvProfile.user_id)
    .order('season', { ascending: false });

  let badges: FullCricketCV['badges'] = [];
  if (cvProfile.show_badges) {
    try {
      const { data } = await supabase
        .from('player_badges')
        .select('awarded_at, badges(name, emoji, rarity)')
        .eq('user_id', cvProfile.user_id);
      if (data) {
        badges = (data as unknown as Array<{ awarded_at: string; badges: { name: string; emoji: string; rarity: string } | null }>).map((r) => ({
          name: r.badges?.name ?? '',
          emoji: r.badges?.emoji ?? '',
          rarity: r.badges?.rarity ?? '',
          awarded_at: r.awarded_at,
        }));
      }
    } catch {
      // badges not yet live
    }
  }

  let qualifications: FullCricketCV['qualifications'] = [];
  if (cvProfile.show_qualifications) {
    try {
      const { data } = await supabase
        .from('member_qualifications')
        .select('completed_date, is_verified, ecb_course_types(name, category)')
        .eq('user_id', cvProfile.user_id);
      if (data) {
        qualifications = (data as unknown as Array<{ completed_date: string; is_verified: boolean; ecb_course_types: { name: string; category: string } | null }>).map((r) => ({
          name: r.ecb_course_types?.name ?? '',
          category: r.ecb_course_types?.category ?? '',
          completed_date: r.completed_date,
          is_verified: r.is_verified,
        }));
      }
    } catch {
      // ECB courses not yet live
    }
  }

  const { data: membership } = await supabase
    .from('club_members')
    .select('clubs(name)')
    .eq('user_id', cvProfile.user_id)
    .limit(1)
    .maybeSingle();
  const currentClub = (membership as { clubs: { name: string } | null } | null)?.clubs?.name;

  return {
    success: true,
    data: {
      profile: cvProfile,
      seasonStats: (seasonStats ?? []) as CVSeasonStats[],
      badges,
      qualifications,
      currentClub: currentClub ?? undefined,
    },
  };
}

