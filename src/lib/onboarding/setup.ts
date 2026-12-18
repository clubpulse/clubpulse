// Pure. The SHIFTUP initial setup: which questions each kind of person is asked, in what order, what an answer may be,
// and how the answers map onto the profile, Net Lab and Community defaults. The server checks every value with
// cleanAnswers; the screens only decide what to show. Keep expo/ out of this file: the phone shows the same /onboarding
// page in its web view, so there is one flow.

export const SETUP_ROLES = ['player', 'coach', 'parent', 'club_admin'] as const;
export type SetupRole = (typeof SETUP_ROLES)[number];

export const SETUP_ROLE_LABELS: Record<SetupRole, string> = { player: 'Player', coach: 'Coach', parent: 'Parent or guardian', club_admin: 'Club official' };

/**
 * Roles finishing setup may write onto user_roles.
 * Player matches POST /api/profile/roles: it is the only role anyone may add with no further check.
 * Parent is written only for a confirmed adult (see roleGrantedBySetup). A parent row does not satisfy
 * is_real_coach and does not open another person's analysis or clips. Child records still require a
 * parent_child_links row, and registering a child checks adult eligibility on its own.
 * Coach and club official are never written here. A club admin sets club_members.role to coach, which
 * creates the coach profile, and then approves that profile. A DBS check is still required for under-18s.
 */
export const SELF_SERVE_SETUP_ROLES: SetupRole[] = ['player', 'parent'];

/** Whether finishing setup may add this role. Coach and club official are always refused. */
export function roleGrantedBySetup(role: SetupRole, under18: boolean): boolean {
  if (role === 'player') return true;
  if (role === 'parent') return !under18;
  return false;
}

export type BattingHand = 'right' | 'left';
export type BattingOrder = 'top' | 'middle' | 'lower';
export type BowlingArm = 'right' | 'left' | 'ambidextrous' | 'none';
export type BowlingType = 'fast' | 'medium' | 'off_spin' | 'leg_spin' | 'mystery' | 'none';
export type Units = 'metric' | 'imperial';

export type SetupAnswers = {
  role?: SetupRole;
  battingHand?: BattingHand;
  battingOrder?: BattingOrder;
  bowlingArm?: BowlingArm;
  bowlingType?: BowlingType;
  keepsWicket?: boolean;
  goals?: string[];
  clubOrAcademy?: string;
  units?: Units;
};

export type Choice<T extends string> = { value: T; label: string };
export const BATTING_HANDS: Choice<BattingHand>[] = [{ value: 'right', label: 'Right-hand bat' }, { value: 'left', label: 'Left-hand bat' }];
export const BATTING_ORDERS: Choice<BattingOrder>[] = [{ value: 'top', label: 'Top order 1–3' }, { value: 'middle', label: 'Middle order 4–7' }, { value: 'lower', label: 'Lower order 8–11' }];
export const BOWLING_ARMS: Choice<BowlingArm>[] = [{ value: 'right', label: 'Right arm' }, { value: 'left', label: 'Left arm' }, { value: 'ambidextrous', label: 'Ambidextrous' }, { value: 'none', label: 'Not a bowler' }];
export const BOWLING_TYPES: Choice<Exclude<BowlingType, 'none'>>[] = [{ value: 'fast', label: 'Fast' }, { value: 'medium', label: 'Medium' }, { value: 'off_spin', label: 'Off spin' }, { value: 'leg_spin', label: 'Leg spin' }, { value: 'mystery', label: 'Mystery' }];
export const KEEPER_CHOICES: Choice<'yes' | 'no'>[] = [{ value: 'yes', label: 'Yes, I keep' }, { value: 'no', label: 'No' }];
export const UNIT_CHOICES: Choice<Units>[] = [{ value: 'metric', label: 'Metric: km/h · m' }, { value: 'imperial', label: 'Imperial: mph · ft' }];
export const GOAL_SUGGESTIONS = ['Score more runs', 'Bowl faster', 'Take more wickets', 'Fix my technique', 'Get fitter', 'Improve my fielding', 'Play at a higher level', 'Stay injury free'];
export const MAX_GOALS = 3;
export const MAX_GOAL_LENGTH = 60;
export const MAX_CLUB_LENGTH = 120;

export type StepId = 'role' | 'bat_hand' | 'bat_order' | 'bowl_arm' | 'bowl_type' | 'keeper' | 'goals' | 'club_units' | 'consent' | 'link_parent' | 'done';

/** Steps that can be skipped with "Skip for now". */
export const OPTIONAL_STEPS: StepId[] = ['goals', 'club_units'];

/**
 * The questions for this person, in order. Players are asked how they bat, bowl and keep; coaches, parents and club
 * officials go straight to club and units. Someone who does not bowl is never asked what they bowl. An under-18 is
 * shown a calm "link a parent or guardian" step where an adult is asked to consent to uploads.
 */
export function stepsFor(role: SetupRole | undefined, opts: { junior?: boolean; bowls?: boolean } = {}): StepId[] {
  const out: StepId[] = ['role'];
  if (!role) return out;
  if (role === 'player') {
    out.push('bat_hand', 'bat_order', 'bowl_arm');
    if (opts.bowls !== false) out.push('bowl_type');
    out.push('keeper', 'goals');
  }
  out.push('club_units');
  out.push(opts.junior ? 'link_parent' : 'consent');
  out.push('done');
  return out;
}

/** Whether the person bowls, from the arm answer. Unanswered counts as bowling so the next question is still asked. */
export const bowlsFrom = (a: SetupAnswers): boolean => a.bowlingArm !== 'none';

/** Position in the flow for the thin progress bar, 0 to 1. */
export function progressOf(steps: StepId[], step: StepId): number {
  const i = steps.indexOf(step);
  return i < 0 ? 0 : steps.length <= 1 ? 1 : i / (steps.length - 1);
}

const isOneOf = <T extends string>(list: readonly { value: T }[] | readonly T[], v: unknown): v is T =>
  typeof v === 'string' && (list as readonly unknown[]).some((x) => (typeof x === 'string' ? x : (x as { value: string }).value) === v);

/** Only known values survive. Anything else is dropped, never guessed. A person who does not bowl has no bowling type. */
export function cleanAnswers(input: unknown): SetupAnswers {
  const i = input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
  const out: SetupAnswers = {};
  if (isOneOf(SETUP_ROLES, i.role)) out.role = i.role;
  if (isOneOf(BATTING_HANDS, i.battingHand)) out.battingHand = i.battingHand;
  if (isOneOf(BATTING_ORDERS, i.battingOrder)) out.battingOrder = i.battingOrder;
  if (isOneOf(BOWLING_ARMS, i.bowlingArm)) out.bowlingArm = i.bowlingArm;
  if (isOneOf(BOWLING_TYPES, i.bowlingType)) out.bowlingType = i.bowlingType;
  if (out.bowlingArm === 'none') out.bowlingType = 'none';
  if (typeof i.keepsWicket === 'boolean') out.keepsWicket = i.keepsWicket;
  if (Array.isArray(i.goals)) {
    const goals = i.goals.filter((g): g is string => typeof g === 'string').map((g) => g.replace(/\s+/g, ' ').trim().slice(0, MAX_GOAL_LENGTH)).filter(Boolean);
    out.goals = [...new Set(goals)].slice(0, MAX_GOALS);
  }
  if (typeof i.clubOrAcademy === 'string') {
    const club = i.clubOrAcademy.replace(/\s+/g, ' ').trim().slice(0, MAX_CLUB_LENGTH);
    if (club) out.clubOrAcademy = club;
  }
  if (isOneOf(UNIT_CHOICES, i.units)) out.units = i.units;
  return out;
}

/** The value for netlab_profiles.batting_hand */
export const netlabHandFor = (hand: BattingHand | undefined): 'RHB' | 'LHB' | null => (hand === 'right' ? 'RHB' : hand === 'left' ? 'LHB' : null);

/** community_profiles.batting_style */
export const communityBattingStyle = (hand: BattingHand | undefined): 'right_hand' | 'left_hand' | null => (hand === 'right' ? 'right_hand' : hand === 'left' ? 'left_hand' : null);

/**
 * community_profiles.bowling_style. Ambidextrous and mystery have no matching value there, so they are left unset
 * rather than put into a wrong one.
 */
export function communityBowlingStyle(arm: BowlingArm | undefined, type: BowlingType | undefined): string | null {
  if (arm === 'none') return 'does_not_bowl';
  if (arm !== 'right' && arm !== 'left') return null;
  const table: Record<string, string> = {
    right_fast: 'right_arm_fast', right_medium: 'right_arm_medium', right_off_spin: 'right_arm_off_spin', right_leg_spin: 'right_arm_leg_spin',
    left_fast: 'left_arm_fast', left_medium: 'left_arm_medium', left_off_spin: 'left_arm_orthodox', left_leg_spin: 'left_arm_chinaman',
  };
  return type ? table[`${arm}_${type}`] ?? null : null;
}

/** community_profiles.primary_role, for a player who answered the cricket questions. Null for anyone else. */
export function communityPrimaryRole(a: SetupAnswers): string | null {
  if (a.role !== 'player' || a.bowlingArm === undefined) return null;
  if (a.keepsWicket) return 'wicketkeeper_batsman';
  if (a.bowlingArm === 'none') return 'batsman';
  return a.battingOrder === 'lower' ? 'bowler' : 'allrounder';
}

/** The columns written on public.profiles. Cricket answers only for players; units and club for everyone. */
export function profileColumns(a: SetupAnswers): Record<string, unknown> {
  const cols: Record<string, unknown> = {};
  if (a.role === 'player') {
    if (a.battingOrder) cols.batting_order = a.battingOrder;
    if (a.bowlingArm) cols.bowling_arm = a.bowlingArm;
    if (a.bowlingType) cols.bowling_type = a.bowlingType;
    if (a.keepsWicket !== undefined) cols.keeps_wicket = a.keepsWicket;
    if (a.goals) cols.player_goals = a.goals;
  }
  if (a.clubOrAcademy !== undefined) cols.club_or_academy = a.clubOrAcademy;
  if (a.units) cols.preferred_units = a.units;
  return cols;
}

/** The hand /analyse starts with, from the answers: the batting hand, else the bowling arm. */
export const analyseHandFor = (a: { battingHand?: BattingHand; bowlingArm?: BowlingArm }): BattingHand | null =>
  a.battingHand ?? (a.bowlingArm === 'right' || a.bowlingArm === 'left' ? a.bowlingArm : null);
