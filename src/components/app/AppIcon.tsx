// Line icons from the SHIFTUP App Dashboard design. They draw in once (CSS .app-draw) and sit still
// for visitors who ask for reduced motion. No hooks, so server and client components can both use it.

import type { CSSProperties } from 'react';

export const APP_ICON: Record<string, string> = {
  home: 'M4 10.5L12 4l8 6.5V20h-5v-6h-6v6H4z',
  scan: 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10',
  cap: 'M2 9l10-5 10 5-10 5zM6 11v5c3.5 2.5 8.5 2.5 12 0v-5',
  pulse: 'M2 12h4l2.5-6 4 12 2.5-6H22',
  chat: 'M4 5h16v11H9l-5 4zM8 10h8M8 13h5',
  users: 'M9 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3 19c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2M17 11a2.5 2.5 0 1 0 0-5M16.5 13.9c2.4.2 4 1.8 4.5 4.6',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  cal: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  star: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  clip: 'M4 6h12v12H4zM16 10l4-2v8l-4-2',
  coins: 'M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  card: 'M3 6h18v12H3zM3 10h18',
  bat: 'M10.85 0.25h2.3v2.1h-0.4v6.3h3.85c.5 0 .9.38.9.88v12.2c0 1.5-1.15 2.45-2.75 2.45H9.25c-1.6 0-2.75-.95-2.75-2.45V9.03c0-.5.4-.88.9-.88h3.85V2.35h-.4V0.25z',
  shirt: 'M8 4l4 2 4-2 4 3-3 2v11H7V9L4 7z',
  shoe: 'M4 16c2.2-1.2 4.4-1.2 6.4 0L14 17h6v3H4zM8.2 16V9.5h3.6L14 16',
  flame: 'M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z',
  out: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',
  chevron: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5 9-10',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M8 13h8M8 17h5',
};

/** Which icon a menu label uses. */
const BY_LABEL: Record<string, string> = {
  home: 'home', analysis: 'scan', analyse: 'scan', academy: 'cap', wellness: 'pulse', 'coach ai': 'chat', community: 'users', students: 'users',
  reviews: 'clip', sessions: 'cal', messages: 'chat', 'my juniors': 'users', juniors: 'users', fixtures: 'cal', profile: 'user',
  rewards: 'star', progress: 'chart', safety: 'shield', consent: 'shield', discover: 'search', members: 'users', coaches: 'cap', welfare: 'shield', player: 'flame', coach: 'cap', parent: 'users', 'club admin': 'shield', volunteering: 'star', 'platform admin': 'shield', scores: 'coins', calendar: 'cal', profile_: 'user',
  coaching: 'cap', 'form guide': 'chart', 'player report': 'chart', development: 'chart', qualifications: 'file', noticeboard: 'file', documents: 'file', 'club bible': 'file', finance: 'coins', 'match day': 'cal', availability: 'cal', 'team selection': 'users', companion: 'chat',
  'club home': 'home', safeguarding: 'shield', 'join & invites': 'users', 'my progress': 'chart', 'practice plan': 'cal',
};

export function iconFor(label: string): string | null {
  return BY_LABEL[label.trim().toLowerCase()] ?? null;
}

export function AppIcon({ name, size = 20, stroke = 1.75, draw = true, style }: { name: string; size?: number; stroke?: number; draw?: boolean; style?: CSSProperties }) {
  if (name === 'bat') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flex: 'none', ...style }}>
        <g transform="rotate(-28 12 12)">
          <rect x="10.85" y="0.25" width="2.3" height="2.1" rx="0.4" />
          <rect x="11.25" y="2.1" width="1.5" height="6.3" rx="0.25" />
          <path d="M7.4 8.15h9.2c.5 0 .9.38.9.88v12.2c0 1.5-1.15 2.45-2.75 2.45H9.25c-1.6 0-2.75-.95-2.75-2.45V9.03c0-.5.4-.88.9-.88z" />
        </g>
      </svg>
    );
  }
  const d = APP_ICON[name];
  if (!d) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', ...style }}>
      <path d={d} pathLength={1} strokeDasharray={draw ? 1 : undefined} strokeDashoffset={0} className={draw ? 'app-draw' : undefined} />
    </svg>
  );
}
