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
  bat: 'M10.7 1.2h2.6v1.8h-.35v5.4h3.7c.7 0 1.25.55 1.25 1.25v10.1c0 1.7-1.35 2.85-3.2 2.85H9.3c-1.85 0-3.2-1.15-3.2-2.85V9.65c0-.7.55-1.25 1.25-1.25h3.7V3h-.35V1.2z',
  shirt: 'M8.2 3.6 12 5.4l3.8-1.8 4.1 2.7-2.5 2.1V20.4H6.6V8.4L4.1 6.3z',
  shoe: 'M3.4 15.2c1.6-.2 2.8-1.4 3.4-3.1.4-1.1 1.3-1.8 2.5-1.8h2.1c.7 0 1.3.4 1.6 1l1.3 2.6c.4.8 1.2 1.3 2.1 1.3H20.6c.6 0 1 .4 1 1v2.2c0 .6-.4 1-1 1H4.4c-.6 0-1-.4-1-1v-2.2c0-.6.4-1 1-1z',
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
        <g transform="rotate(-22 12 12)">
          <rect x="10.55" y="0.4" width="2.9" height="1.7" rx="0.45" />
          <rect x="11.15" y="1.9" width="1.7" height="6.15" rx="0.3" />
          <path d="M7.15 7.85h9.7c.62 0 1.12.5 1.12 1.12v10.05c0 1.78-1.38 2.95-3.28 2.95H9.31c-1.9 0-3.28-1.17-3.28-2.95V8.97c0-.62.5-1.12 1.12-1.12z" />
          <rect x="11.35" y="8.55" width="1.3" height="11.4" rx="0.4" fill="#F5F4EF" opacity="0.28" />
        </g>
      </svg>
    );
  }
  if (name === 'shoe') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flex: 'none', ...style }}>
        <path d="M3.2 16.1c1.55-.15 2.7-1.25 3.25-2.85.42-1.2 1.4-1.95 2.7-1.95h1.85c.78 0 1.48.42 1.82 1.12l1.22 2.45c.38.76 1.15 1.23 2 1.23h4.55c.72 0 1.3.58 1.3 1.3v1.85c0 .72-.58 1.3-1.3 1.3H4.5c-.72 0-1.3-.58-1.3-1.3V17.4c0-.72.58-1.3 1.3-1.3z" />
        <path d="M8.55 12.05h2.35l.7 1.55H8.2z" fill="#F5F4EF" opacity="0.35" />
        <rect x="3.4" y="18.55" width="17.2" height="1.15" rx="0.4" />
      </svg>
    );
  }
  if (name === 'shirt') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flex: 'none', ...style }}>
        <path d="M8.15 3.55 12 5.45l3.85-1.9 4.05 2.55-2.35 2.05v11.7H6.45V8.15L4.1 6.1z" />
        <path d="M10.15 5.15h3.7c0 1.15-.82 2.05-1.85 2.05s-1.85-.9-1.85-2.05z" fill="#F5F4EF" opacity="0.35" />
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
