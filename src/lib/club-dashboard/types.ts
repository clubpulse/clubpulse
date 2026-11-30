// The club dashboard's shapes. Each role has its own view type, and a view holds only what that role may see.
// Everything here is example data for now (see fixtures.ts); no production table is read.

export type DashboardRole = 'head_coach' | 'age_group_coach' | 'admin' | 'welfare_officer';
export const DASHBOARD_ROLES: DashboardRole[] = ['head_coach', 'age_group_coach', 'admin', 'welfare_officer'];

export type PillarKey = 'technique' | 'community' | 'wellness' | 'academy';
/** The pillars that are on. Community is off until moderation exists. */
export type ActivePillarKey = Exclude<PillarKey, 'community'>;
export const ACTIVE_PILLARS: ActivePillarKey[] = ['technique', 'wellness', 'academy'];

export type AgeGroup = 'U11' | 'U13' | 'U15' | 'U17';
export const AGE_GROUPS: AgeGroup[] = ['U11', 'U13', 'U15', 'U17'];

export type Confidence = 'high' | 'medium' | 'low';
export type Availability = 'available' | 'doubtful' | 'unavailable';
export type Load = 'light' | 'steady' | 'heavy';

/** Every view says its data is example data; the badge is drawn from this. */
type Example = { exampleData: true; clubName: string; asOf: string };

export type PillarScores = Record<ActivePillarKey, number>;

export type HeadCoachView = Example & {
  role: 'head_coach';
  /** Eight weeks, oldest first, club-wide averages out of 100. */
  trend: Array<{ week: string } & PillarScores>;
  ageGroups: Array<{ ageGroup: AgeGroup; squadSize: number; current: number; change4Weeks: number; status: 'improving' | 'stalling' }>;
  coachActivity: Array<{ coach: string; ageGroup: AgeGroup; sessionsReviewed: number; drillsSet: number }>;
  totals: { sessionsReviewed: number; drillsSet: number; improving: number; stalling: number };
};

export type SquadPlayerRow = {
  label: string;
  /** Null when confidence is low: no score is shown. */
  score: number | null;
  confidence: Confidence;
  availability: Availability;
  load: Load;
  sessionsThisWeek: number;
  drillsSet: number;
  drillsDone: number;
};

export type AgeGroupCoachView = Example & {
  role: 'age_group_coach';
  ageGroup: AgeGroup;
  squadSize: number;
  players: SquadPlayerRow[];
  /** Up to three players to work with this week. Never includes a low-confidence player. */
  workWith: Array<{ label: string; focus: string }>;
  drills: { set: number; done: number };
  availability: Record<Availability, number>;
  squadAverage: number | null;
};

export type AdminView = Example & {
  role: 'admin';
  activeUsers: { last28Days: number; previous28Days: number };
  usage: Array<{ week: string; activeUsers: number; sessionsAnalysed: number }>;
  plan: { name: string; status: 'active' | 'past due' | 'cancelled'; seatsUsed: number; seatsIncluded: number; renews: string; lastInvoice: 'paid' | 'open' | 'failed' };
  membership: { total: number; playing: number; juniors: number; coaches: number; parents: number; byAgeGroup: Array<{ ageGroup: AgeGroup; members: number }> };
};

export type WelfareFlag = { ref: string; playerLabel: string; ageGroup: AgeGroup; kind: 'injury' | 'wellbeing'; status: 'open' | 'monitoring' | 'closed'; opened: string; note: string };
export type Progress = { done: number; total: number };

export type WelfareView = Example & {
  role: 'welfare_officer';
  flags: WelfareFlag[];
  ageVerification: Progress;
  guardianConsent: Progress;
  filmingConsent: { granted: number; pending: number; declined: number; total: number };
  outstanding: Array<{ playerLabel: string; ageGroup: AgeGroup; missing: string[] }>;
  alertLog: Array<{ when: string; kind: 'flag opened' | 'flag closed' | 'consent reminder' | 'age check failed'; summary: string }>;
};

export type DashboardView = HeadCoachView | AgeGroupCoachView | AdminView | WelfareView;
