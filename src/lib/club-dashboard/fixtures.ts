// Example data for the club dashboard. Every record here is invented: "Player A", "Coach A", "Example Cricket Club".
// It is shaped like the future tables, so each record also carries fields that most roles must never see
// (welfare notes, consent status, scores). The loaders in loaders.ts pick what each role may have.

import type { AgeGroup, Availability, Confidence, PillarScores } from './types';

export const EXAMPLE_CLUB = { name: 'Example Cricket Club', asOf: '2026-11-30' };

export const WEEKS = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6', 'Wk 7', 'Wk 8'];

/** Club-wide pillar averages, out of 100, oldest week first. */
export const PILLAR_WEEKLY: PillarScores[] = [
  { technique: 52, wellness: 61, academy: 44 },
  { technique: 54, wellness: 60, academy: 47 },
  { technique: 55, wellness: 63, academy: 49 },
  { technique: 58, wellness: 62, academy: 52 },
  { technique: 59, wellness: 64, academy: 55 },
  { technique: 62, wellness: 63, academy: 58 },
  { technique: 63, wellness: 66, academy: 60 },
  { technique: 66, wellness: 67, academy: 63 },
];

/** Each age group's average overall score, eight weeks, oldest first. */
export const AGE_GROUP_SERIES: Record<AgeGroup, { squadSize: number; series: number[] }> = {
  U11: { squadSize: 14, series: [48, 49, 51, 52, 54, 57, 59, 61] },
  U13: { squadSize: 16, series: [55, 55, 56, 57, 58, 58, 59, 60] },
  U15: { squadSize: 15, series: [61, 62, 61, 62, 62, 61, 62, 62] },
  U17: { squadSize: 12, series: [66, 66, 65, 66, 66, 67, 66, 66] },
};

export const COACHES = [
  { id: 'c-a', label: 'Coach A', ageGroup: 'U11' as AgeGroup, sessionsReviewed: 18, drillsSet: 31 },
  { id: 'c-b', label: 'Coach B', ageGroup: 'U13' as AgeGroup, sessionsReviewed: 22, drillsSet: 40 },
  { id: 'c-c', label: 'Coach C', ageGroup: 'U15' as AgeGroup, sessionsReviewed: 9, drillsSet: 12 },
  { id: 'c-d', label: 'Coach D', ageGroup: 'U17' as AgeGroup, sessionsReviewed: 6, drillsSet: 8 },
];

export type RawPlayer = {
  id: string;
  label: string;
  ageGroup: AgeGroup;
  junior: boolean;
  overall: number | null;
  confidence: Confidence;
  /** The one thing to work on, when the read is trustworthy enough to name one. */
  focus: string | null;
  sessionsThisWeek: number;
  drillsSet: number;
  drillsDone: number;
  availability: Availability;
  // Fields below are not for coaches and never for the admin: they belong to the welfare officer only.
  welfare: { flag: 'none' | 'injury' | 'wellbeing'; status: 'open' | 'monitoring' | 'closed'; opened: string | null; note: string };
  consent: { ageVerified: boolean; guardianConsent: boolean; filming: 'granted' | 'pending' | 'declined' };
};

const none = { flag: 'none', status: 'closed', opened: null, note: '' } as const;
const ok = { ageVerified: true, guardianConsent: true, filming: 'granted' } as const;

export const PLAYERS: RawPlayer[] = [
  // U13: the squad the example age-group coach sees
  { id: 'p-a', label: 'Player A', ageGroup: 'U13', junior: true, overall: 71, confidence: 'high', focus: 'Head position at the crease', sessionsThisWeek: 3, drillsSet: 4, drillsDone: 4, availability: 'available', welfare: none, consent: ok },
  { id: 'p-b', label: 'Player B', ageGroup: 'U13', junior: true, overall: 58, confidence: 'high', focus: 'Front-foot balance', sessionsThisWeek: 2, drillsSet: 4, drillsDone: 2, availability: 'available', welfare: none, consent: ok },
  { id: 'p-c', label: 'Player C', ageGroup: 'U13', junior: true, overall: 64, confidence: 'medium', focus: 'Back-lift height', sessionsThisWeek: 4, drillsSet: 3, drillsDone: 3, availability: 'doubtful', welfare: { flag: 'injury', status: 'monitoring', opened: '2026-11-24', note: 'Shoulder niggle reported after training' }, consent: ok },
  { id: 'p-d', label: 'Player D', ageGroup: 'U13', junior: true, overall: null, confidence: 'low', focus: null, sessionsThisWeek: 1, drillsSet: 2, drillsDone: 0, availability: 'available', welfare: none, consent: { ageVerified: true, guardianConsent: true, filming: 'pending' } },
  { id: 'p-e', label: 'Player E', ageGroup: 'U13', junior: true, overall: 49, confidence: 'medium', focus: 'Release point', sessionsThisWeek: 2, drillsSet: 5, drillsDone: 3, availability: 'available', welfare: none, consent: ok },
  { id: 'p-f', label: 'Player F', ageGroup: 'U13', junior: true, overall: 77, confidence: 'high', focus: 'Weight transfer', sessionsThisWeek: 5, drillsSet: 3, drillsDone: 3, availability: 'available', welfare: { flag: 'wellbeing', status: 'open', opened: '2026-11-27', note: 'Parent asked for a welfare check-in' }, consent: ok },
  { id: 'p-g', label: 'Player G', ageGroup: 'U13', junior: true, overall: null, confidence: 'low', focus: null, sessionsThisWeek: 0, drillsSet: 2, drillsDone: 0, availability: 'unavailable', welfare: none, consent: { ageVerified: true, guardianConsent: false, filming: 'pending' } },
  { id: 'p-h', label: 'Player H', ageGroup: 'U13', junior: true, overall: 61, confidence: 'medium', focus: 'Follow-through', sessionsThisWeek: 3, drillsSet: 4, drillsDone: 4, availability: 'available', welfare: none, consent: ok },
  // U15
  { id: 'p-i', label: 'Player I', ageGroup: 'U15', junior: true, overall: 69, confidence: 'high', focus: 'Shoulder alignment', sessionsThisWeek: 3, drillsSet: 4, drillsDone: 3, availability: 'available', welfare: none, consent: ok },
  { id: 'p-j', label: 'Player J', ageGroup: 'U15', junior: true, overall: 55, confidence: 'medium', focus: 'Run-up rhythm', sessionsThisWeek: 2, drillsSet: 3, drillsDone: 1, availability: 'available', welfare: { flag: 'injury', status: 'open', opened: '2026-11-26', note: 'Ankle sprain, resting' }, consent: ok },
  { id: 'p-k', label: 'Player K', ageGroup: 'U15', junior: true, overall: null, confidence: 'low', focus: null, sessionsThisWeek: 1, drillsSet: 1, drillsDone: 0, availability: 'doubtful', welfare: none, consent: { ageVerified: false, guardianConsent: true, filming: 'declined' } },
  // U11
  { id: 'p-l', label: 'Player L', ageGroup: 'U11', junior: true, overall: 52, confidence: 'medium', focus: 'Grip', sessionsThisWeek: 2, drillsSet: 2, drillsDone: 2, availability: 'available', welfare: none, consent: { ageVerified: true, guardianConsent: true, filming: 'pending' } },
  // U17
  { id: 'p-m', label: 'Player M', ageGroup: 'U17', junior: true, overall: 73, confidence: 'high', focus: 'Backswing path', sessionsThisWeek: 4, drillsSet: 3, drillsDone: 3, availability: 'available', welfare: none, consent: ok },
];

export const EXAMPLE_SQUAD: AgeGroup = 'U13';

/** Club-level counts the admin sees. Counts only: there is no row for any person here. */
export const USAGE_WEEKLY = [
  { week: 'Wk 1', activeUsers: 96, sessionsAnalysed: 142 },
  { week: 'Wk 2', activeUsers: 101, sessionsAnalysed: 150 },
  { week: 'Wk 3', activeUsers: 104, sessionsAnalysed: 158 },
  { week: 'Wk 4', activeUsers: 110, sessionsAnalysed: 171 },
  { week: 'Wk 5', activeUsers: 108, sessionsAnalysed: 166 },
  { week: 'Wk 6', activeUsers: 117, sessionsAnalysed: 180 },
  { week: 'Wk 7', activeUsers: 121, sessionsAnalysed: 188 },
  { week: 'Wk 8', activeUsers: 126, sessionsAnalysed: 197 },
];

export const PLAN = { name: 'Club', status: 'active', seatsUsed: 186, seatsIncluded: 250, renews: '2027-02-01', lastInvoice: 'paid' } as const;

export const MEMBERSHIP = {
  total: 214, playing: 118, juniors: 57, coaches: 9, parents: 30,
  byAgeGroup: [{ ageGroup: 'U11', members: 14 }, { ageGroup: 'U13', members: 16 }, { ageGroup: 'U15', members: 15 }, { ageGroup: 'U17', members: 12 }],
} as const;

export const ALERT_LOG = [
  { when: '2026-11-27', kind: 'flag opened', summary: 'Wellbeing check-in requested for Player F (U13)' },
  { when: '2026-11-26', kind: 'flag opened', summary: 'Injury reported for Player J (U15)' },
  { when: '2026-11-25', kind: 'consent reminder', summary: 'Reminder sent to the guardian of Player G (U13)' },
  { when: '2026-11-24', kind: 'flag opened', summary: 'Injury reported for Player C (U13)' },
  { when: '2026-11-22', kind: 'age check failed', summary: 'Age check for Player K (U15) did not match; held for review' },
] as const;
