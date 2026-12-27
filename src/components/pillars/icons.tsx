import type { ReactElement } from 'react';

/** One icon family for the pillar pages: 24px grid, 1.75 stroke, round caps and joins, currentColor. */
const PATHS = {
  record: ['M3 7h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3z', 'M17 11l4-2.5v7L17 13'],
  review: ['M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z', 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  practise: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z', 'M12 12h.01'],
  compare: ['M4 8h13', 'M13 4l4 4-4 4', 'M20 16H7', 'M11 12l-4 4 4 4'],
  phone: ['M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3z', 'M11 18h2'],
  person: ['M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 21v-5a6 6 0 0 1 12 0v5'],
  steady: ['M4 20h16', 'M12 20V8', 'M8 8l4-4 4 4'],
  frame: ['M4 9V5h4', 'M16 5h4v4', 'M20 15v4h-4', 'M8 19H4v-4'],
  book: ['M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z', 'M4 5.5V21.5', 'M8 8h8'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  quiz: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7', 'M12 17h.01'],
  arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
  moon: ['M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z'],
  mind: ['M12 3a6 6 0 0 0-6 6c0 2 1 3.3 2 4.5.7.9 1 1.6 1 2.5h6c0-.9.3-1.6 1-2.5 1-1.2 2-2.5 2-4.5a6 6 0 0 0-6-6z', 'M10 20h4'],
  drop: ['M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z'],
  list: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4.5 6h.01', 'M4.5 12h.01', 'M4.5 18h.01'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  shield: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', 'M8.5 12l2.5 2.5 4.5-5'],
  users: ['M9 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z', 'M3 19c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2', 'M17 11a2.5 2.5 0 1 0 0-5', 'M16.5 13.9c2.4.2 4 1.8 4.5 4.6'],
  chat: ['M4 5h16v11H9l-5 4z', 'M8 10h8', 'M8 13h5'],
  trophy: ['M8 4h8v5a4 4 0 0 1-8 0z', 'M8 6H5a2 2 0 0 0 2 4', 'M16 6h3a2 2 0 0 1-2 4', 'M12 13v4', 'M8.5 20h7'],
  pin: ['M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z', 'M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  globe: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3 12h18', 'M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z'],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, label }: { name: IconName; size?: number; label?: string }): ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {PATHS[name].map((d) => <path key={d} d={d} />)}
    </svg>
  );
}
