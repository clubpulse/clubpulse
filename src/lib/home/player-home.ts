// Pure rules for the player's Home. No database calls here, so each rule can be tested on its own.
// The data contract is in docs/design-v7/phase-4-1/PLAYER_HOME_DATA_CONTRACT.md.

/** Every number or list on Home is one of these, so a failed read can never pass for a real zero. */
export type Loaded<T> =
  | { state: 'ok'; data: T }
  | { state: 'empty' }
  | { state: 'error' }
  | { state: 'unavailable'; reason: string };

export const ok = <T,>(data: T): Loaded<T> => ({ state: 'ok', data });
export const empty = <T = never,>(): Loaded<T> => ({ state: 'empty' });
export const failed = <T = never,>(): Loaded<T> => ({ state: 'error' });
export const unavailable = <T = never,>(reason: string): Loaded<T> => ({ state: 'unavailable', reason });

/** How many saved analyses are read to build the list and the technique assessment. */
export const ANALYSIS_WINDOW = 30;

/**
 * Where a saved pose analysis opens. A clip filmed in a session opens its session report; an older single clip opens as a
 * one-ball report ("r-" and the analysis id). Both routes check ownership (or a linked coach) through row security.
 */
export function analysisHref(row: { id: string; session_id?: string | null }): string {
  return row.session_id ? `/sessions/${row.session_id}` : `/sessions/r-${row.id}`;
}

/** The count, honestly labelled: the true total, and how many of those the page used. */
export function analysisCountText(total: number, used: number): { value: string; sub: string } {
  if (total <= used) return { value: String(total), sub: 'All your saved technique analyses' };
  return { value: String(total), sub: `Your latest ${used} are used for the assessment` };
}

export type BookingRow = { id: string; session_date: string; session_time?: string | null; status: string; listing?: { title?: string | null } | null };
export type FixtureRow = { id?: string; opponent?: string | null; match_date?: string | null; start_time?: string | null; my_status?: string | null };

export type ScheduleItem = {
  key: string;
  kind: 'booking' | 'fixture';
  title: string;
  /** yyyy-mm-dd */
  date: string;
  time: string | null;
  status: { label: string; tone: 'positive' | 'attention' | 'neutral' } | null;
  href: string;
};

export const BOOKINGS_HREF = '/coaching?tab=my-bookings';
export const FIXTURES_HREF = '/availability';

/** Bookings that are still to come: waiting for the coach, or confirmed, from today (UK date) onwards. */
export function upcomingBookingItems(rows: BookingRow[], todayUk: string): ScheduleItem[] {
  return rows
    .filter((b) => (b.status === 'pending' || b.status === 'confirmed') && typeof b.session_date === 'string' && b.session_date >= todayUk)
    .map((b) => ({
      key: `booking-${b.id}`,
      kind: 'booking' as const,
      title: b.listing?.title?.trim() || 'Coaching session',
      date: b.session_date,
      time: b.session_time ? b.session_time.slice(0, 5) : null,
      status: b.status === 'confirmed' ? { label: 'Confirmed', tone: 'positive' as const } : { label: 'Waiting for your coach to confirm', tone: 'attention' as const },
      href: BOOKINGS_HREF,
    }));
}

/** Fixtures are only offered when the fixtures feature is open. Closed means no fixture is ever listed or linked. */
export function fixtureItems(rows: FixtureRow[], fixturesOpen: boolean): ScheduleItem[] {
  if (!fixturesOpen) return [];
  return rows.filter((f) => typeof f.match_date === 'string' && f.match_date).map((f, i) => ({
    key: `fixture-${f.id ?? i}`,
    kind: 'fixture' as const,
    title: `Fixture v ${f.opponent?.trim() || 'opponent to be confirmed'}`,
    date: f.match_date as string,
    time: f.start_time ? f.start_time.slice(0, 5) : null,
    status: f.my_status === 'available' ? { label: 'You are available', tone: 'positive' as const } : { label: 'Reply with your availability', tone: 'attention' as const },
    href: FIXTURES_HREF,
  }));
}

/** One dated list, soonest first. */
export function mergeSchedule(...lists: ScheduleItem[][]): ScheduleItem[] {
  return lists.flat().sort((a, b) => (a.date + (a.time ?? '99:99')).localeCompare(b.date + (b.time ?? '99:99')));
}

/** The next supported session, or null. Always points at a page that is open. */
export function pickNextSession(items: ScheduleItem[]): ScheduleItem | null {
  return items[0] ?? null;
}

export function formatDay(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(d);
}
