// The four role pages in the app: Player, Coach, Parent and Admin. Mirrors the website
// (src/lib/nav/role-pages.ts): the same names, colours and wording, with the app's own screens
// as each page's tools. The figures come from GET /api/role-page.

import type { UserRole } from './roles';
import { VOLUNTEERS_ENABLED } from '../constants/features';

export type PageRole = 'player' | 'coach' | 'parent' | 'admin';

/** Where a button goes: a screen in the app, or a SHIFTUP web page shown inside it. */
export type Target = { screen: string } | { web: string; title: string; camera?: boolean };

export type RoleTool = { label: string; detail: string; icon: string; tint: string; to: Target };

export type RolePageConfig = {
  role: PageRole;
  title: string;
  /** The words between the person's name and the title: "Sam, as a Player" */
  lead: string;
  tagline: string;
  icon: string;
  from: string;
  to: string;
  action: { label: string; to: Target };
  tools: RoleTool[];
};

const analyse: Target = { screen: '/analyse' };

export const ROLE_PAGES: Record<PageRole, RolePageConfig> = {
  player: {
    role: 'player', title: 'Player', lead: 'as a', icon: 'cricket-bat-and-ball', from: '#22C55E', to: '#86EFAC',
    tagline: 'Film one clip, get one clear fix.',
    action: { label: 'Film & report', to: analyse },
    tools: [
      { label: 'Action Replay', detail: 'Film a shot or a delivery', icon: 'movie-camera', tint: '#F97316', to: analyse },
      { label: 'Coaching', detail: 'Highlights, progress and coaches', icon: 'chart-with-upwards-trend', tint: '#F97316', to: { screen: '/coaching' } },
      { label: 'Academy', detail: 'Lessons and a practice plan', icon: 'books', tint: '#A78BFA', to: { screen: '/academy' } },
      { label: 'Match Play', detail: 'Daily quizzes and Season Manager', icon: 'joystick', tint: '#A78BFA', to: { screen: '/games' } },
      { label: 'Run Chase', detail: 'Daily, weekly and monthly goals', icon: 'wrapped-present', tint: '#C6FF1A', to: { screen: '/rewards' } },
      { label: 'Twelfth Man', detail: 'Ask anything about your game', icon: 'brain', tint: '#F97316', to: { screen: '/companion' } },
    ],
  },
  coach: {
    role: 'coach', title: 'Coach', lead: 'as a', icon: 'graduation-cap', from: '#F97316', to: '#FDBA74',
    tagline: 'Clips and players waiting on you.',
    action: { label: 'Review clips', to: analyse },
    tools: [
      { label: 'Fixture Card', detail: 'Your sessions and bookings', icon: 'spiral-calendar-pad', tint: '#F97316', to: { web: '/coaching?tab=coach', title: 'Coaching' } },
      { label: 'Form Guide', detail: "Your players' technique progress", icon: 'bar-chart', tint: '#F97316', to: { screen: '/player-progress' } },
      { label: 'Action Replay', detail: 'Film a player and mark the clip', icon: 'movie-camera', tint: '#F97316', to: analyse },
      { label: 'Coaches', detail: 'Find and book a coach', icon: 'adult-school', tint: '#C6FF1A', to: { screen: '/(tabs)/coaches' } },
      { label: 'Academy', detail: 'Lessons to share with players', icon: 'books', tint: '#A78BFA', to: { screen: '/academy' } },
      { label: 'Twelfth Man', detail: 'Ideas for drills and sessions', icon: 'brain', tint: '#F97316', to: { screen: '/companion' } },
    ],
  },
  parent: {
    role: 'parent', title: 'Parent', lead: 'as a', icon: 'family', from: '#A78BFA', to: '#C4B5FD',
    tagline: 'Your children, their week and their consents.',
    action: { label: 'Open My Juniors', to: { screen: '/safeguarding' } },
    tools: [
      { label: 'My Juniors', detail: 'Consents, details and safeguarding', icon: 'family', tint: '#A78BFA', to: { screen: '/safeguarding' } },
      { label: 'Add a Junior', detail: 'Link your child to their club', icon: 'heavy-plus-sign', tint: '#A78BFA', to: { screen: '/register-child' } },
      { label: 'Coaches', detail: 'Find and book a coach', icon: 'adult-school', tint: '#C6FF1A', to: { screen: '/(tabs)/coaches' } },
      { label: 'Clubhouse', detail: 'Your club and its members', icon: 'stadium', tint: '#C6FF1A', to: { screen: '/(tabs)/club' } },
      { label: 'Twelfth Man', detail: 'Questions about the game', icon: 'brain', tint: '#F97316', to: { screen: '/companion' } },
    ],
  },
  admin: {
    role: 'admin', title: 'Club Admin', lead: 'as a', icon: 'shield', from: '#F87171', to: '#FCA5A5',
    tagline: 'Every player, adult and junior.',
    action: { label: 'Club progress', to: { screen: '/(tabs)/club' } },
    tools: [
      { label: 'Clubhouse', detail: 'Members, invites and requests', icon: 'stadium', tint: '#C6FF1A', to: { screen: '/(tabs)/club' } },
      ...(VOLUNTEERS_ENABLED ? [
        { label: 'Post a shift', detail: 'Ask members for help', icon: 'cheering-megaphone', tint: '#34D399', to: { screen: '/post-shift' } },
        { label: 'Volunteer shifts', detail: 'What is covered and what is not', icon: 'handshake', tint: '#34D399', to: { screen: '/(tabs)/shifts' } },
      ] : []),
      { label: 'Coaches', detail: 'Approve and review coaches', icon: 'adult-school', tint: '#F97316', to: { screen: '/(tabs)/coaches' } },
      { label: 'Club admin', detail: 'Every admin tool, on the website', icon: 'toolbox', tint: '#F87171', to: { web: '/admin/club', title: 'Club admin' } },
    ],
  },
};

const ORDER: PageRole[] = ['player', 'coach', 'parent', 'admin'];

/** The role pages someone has, from the roles they hold. Volunteer has no page of its own. */
export function rolePagesFor(roles: UserRole[]): PageRole[] {
  const held = roles.length > 0 ? roles : (['player'] as UserRole[]);
  return ORDER.filter((r) => (r === 'admin' ? held.includes('club_admin') : held.includes(r)));
}

export const isPageRole = (v: unknown): v is PageRole => typeof v === 'string' && (ORDER as string[]).includes(v);
