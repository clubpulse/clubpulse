// Net Lab contest: every assumption the outcome engine makes, as a named constant so it can be tuned in one place.
// Units: metres, seconds, degrees unless the name says otherwise.
//
// Ground frame (the same everywhere): origin at the middle of the pitch, x positive towards the OFF side of the batter
// (a left-hander is mirrored on the way in), y along the pitch, positive towards the bowler's end, z up.
// Shot direction 0 is straight back down the pitch towards the bowler, positive towards the off side.

// ── Pitch (Laws of Cricket) ───────────────────────────────────────────────────────────────────────────────────────
export const PITCH_LENGTH = 20.12;
export const STUMPS_Y_BATTER = -PITCH_LENGTH / 2;
export const STUMPS_Y_BOWLER = PITCH_LENGTH / 2;
export const POPPING_CREASE_OFFSET = 1.22;
/** Popping crease at the bowler's end: the bowler's front foot is judged against it */
export const POPPING_CREASE_Y_BOWLER = STUMPS_Y_BOWLER - POPPING_CREASE_OFFSET;
/** Popping crease at the batter's end */
export const POPPING_CREASE_Y_BATTER = STUMPS_Y_BATTER + POPPING_CREASE_OFFSET;
/** Distance a batter runs for one run, crease to crease */
export const RUN_LENGTH = PITCH_LENGTH - 2 * POPPING_CREASE_OFFSET;
export const STUMP_HALF_WIDTH = 0.2286 / 2;
export const STUMP_HEIGHT = 0.711;
export const BALL_RADIUS = 0.0357;
export const BALL_MASS = 0.1559;

// ── Format settings (defaults; the format can override) ───────────────────────────────────────────────────────────
/** Return crease, from the middle-stump line (4 ft 4 in) */
export const RETURN_CREASE_M = 1.32;
/** T20 and One-day playing conditions: the off-side wide guideline is 17 in inside the return crease, 0.89 m from middle stump */
export const WIDE_GUIDELINE_INSIDE_M = 0.432;
export const WIDE_OFF_M = Math.round((RETURN_CREASE_M - WIDE_GUIDELINE_INSIDE_M) * 100) / 100;
/** Leg side: any ball that passes outside leg stump without touching the batter is a wide, so the line is the outer edge of leg stump */
export const WIDE_LEG_M = STUMP_HALF_WIDTH;
/** Test: the Laws set no guideline, so this is a lenient default, "umpire's judgement": the return crease off side, 0.5 m leg side */
export const WIDE_OFF_TEST_M = RETURN_CREASE_M;
export const WIDE_LEG_TEST_M = 0.5;
export const NO_BALL_PENALTY = 1;
export const WIDE_PENALTY = 1;
/** Boundary rope, from the middle of the pitch */
export const BOUNDARY_RADIUS = 65;
/** Inner ring, from the middle of the pitch (30 yards) */
export const INNER_RING_RADIUS = 27.43;
/** Who the review defers to when a part of the review is umpire's call */
export const DEFAULT_ON_FIELD_CALL: 'out' | 'not-out' = 'out';

// ── Ball flight ───────────────────────────────────────────────────────────────────────────────────────────────────
export const GRAVITY = 9.81;
export const AIR_DENSITY = 1.2;
/** Drag coefficient of a cricket ball (assumed; the seam moves it between about 0.35 and 0.5) */
export const DRAG_COEFFICIENT = 0.42;
/** Share of vertical speed kept in a bounce on grass */
export const BOUNCE_RESTITUTION = 0.5;
/** Share of horizontal speed kept in a bounce on grass */
export const BOUNCE_FRICTION_KEEP = 0.88;
/** A rolling ball on outfield grass slows by this much each second */
export const ROLL_DECELERATION = 1.6;
/** Height the bat meets the ball at when the tracker gives none */
export const DEFAULT_CONTACT_HEIGHT = 0.8;
/** The ball is treated as stopped below this speed */
export const STOP_SPEED = 0.4;
/** Time step for the flight simulation */
export const SIM_DT = 0.004;
export const SIM_MAX_TIME = 12;

// ── Length bands (metres from the batter's stumps to where the ball pitched) ───────────────────────────────────────
/** Pace: under 2 a yorker, 2 to 6 full, 6 to 8 good, beyond short */
export const LENGTH_PACE_M = { yorker: 2, full: 6, good: 8 } as const;
/** Spin: under 3 full, 3 to 5 good, beyond short. There is no yorker band for spin. */
export const LENGTH_SPIN_M = { full: 3, good: 5 } as const;
/** A delivery tracked slower than this is read as spin and judged on the spin bands */
export const SPIN_BELOW_KMH = 90;

// ── LBW impact distance (metres from the batter's stumps to where the ball met the pad) ─────────────────────────────
/** With no pose to place the front pad, the pad is taken to be at the popping crease */
export const IMPACT_FALLBACK_M = POPPING_CREASE_OFFSET;
/** Height of the ankle and knee keypoints above the ground: the ball's measured impact height picks the point between them on the shin */
export const PAD_ANKLE_HEIGHT_M = 0.09;
export const PAD_KNEE_HEIGHT_M = 0.5;
/** The front face of the pad is this far in front of the keypoint line, towards the bowler */
export const PAD_FRONT_OFFSET_M = 0.06;
/** The pad cannot be nearer the stumps than this, or further than this */
export const IMPACT_MIN_M = 0.1;
export const IMPACT_MAX_M = 8;
/** The LBW confidence is multiplied by 0.85 to 1 from pose (by the pose's own confidence), and by this when the crease stands in for pose */
export const IMPACT_POSE_FACTOR_MIN = 0.85;
export const IMPACT_FALLBACK_FACTOR = 0.75;

// ── Fielders ──────────────────────────────────────────────────────────────────────────────────────────────────────
/** Time from the ball leaving the bat to a fielder starting to move */
export const FIELDER_REACTION_S = 0.35;
/** Average speed of a fielder tracking a ball (not top sprint) */
export const FIELDER_SPEED = 6.0;
/** How far a fielder reaches for a catch, standing or diving */
export const CATCH_RADIUS = 1.1;
/** A catch is only possible between these heights */
export const CATCH_MIN_Z = 0.15;
export const CATCH_MAX_Z = 2.5;
/** How far a fielder reaches to gather a ball on the ground */
export const PICKUP_RADIUS = 0.8;
/** Time from gathering the ball to releasing the throw */
export const RELEASE_S = 0.6;
export const THROW_SPEED = 28;
/** Wicketkeeper stands this far behind the batter's stumps */
export const KEEPER_DEPTH = 2.4;
export const KEEPER_REACTION_S = 0.2;

// ── Batters ───────────────────────────────────────────────────────────────────────────────────────────────────────
/** Time from contact to setting off */
export const BATTER_START_S = 0.3;
export const BATTER_RUN_SPEED = 7.0;
/** Time to turn at the far end */
export const BATTER_TURN_S = 0.4;
/** Most runs the engine will call by running (a boundary is called separately) */
export const MAX_RUNS_RUN = 3;
/** A shot with less exit speed than this is a defensive stroke: the ball dies in front of the bat */
export const DEFENDED_SPEED = 3.0;

// ── Confidence ────────────────────────────────────────────────────────────────────────────────────────────────────
/** Below this a call is shown with a prompt to accept or replay it */
export const LOW_CONFIDENCE = 0.6;
/** Foot measurement noise (1 sigma) by capture rate: more frames, a steadier landing frame */
export const FOOT_SIGMA_BY_FPS: Record<number, number> = { 60: 0.045, 120: 0.03, 240: 0.02 };
/** Slowest capture rate the tracker accepts; below it the player is asked to change camera settings */
export const MIN_FPS = 60;
