// The player roles the Academy knows. Kept in its own file so a Client Component can use the list without pulling the lesson
// content (and its quiz answers) into the browser bundle. logic.ts re-exports these, so existing imports keep working.

export const ROLES = ['batter', 'bowler', 'all-rounder', 'keeper', 'new'] as const;
export type PlayerRole = (typeof ROLES)[number];
