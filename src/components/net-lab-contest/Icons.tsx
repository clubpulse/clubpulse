// Animated line icons for the contest. Each draws itself in 180 ms (stroke-dash), and does not move for reduced motion.
import type { ReactNode } from 'react';

function Line({ children, size = 28, title }: { children: ReactNode; size?: number; title: string }) {
  return (
    <svg role="img" aria-label={title} width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="nlc-icon">
      {children}
    </svg>
  );
}
const d = { pathLength: 1 } as const;

export const BallIcon = ({ size }: { size?: number }) => (
  <Line size={size} title="Ball"><circle cx="16" cy="16" r="10" {...d} /><path d="M7.5 11c4 2 13 2 17 0M7.5 21c4-2 13-2 17 0" {...d} /></Line>
);
export const BatIcon = ({ size }: { size?: number }) => (
  <Line size={size} title="Bat"><path d="M20 4l8 8-12 12-8-8z" {...d} /><path d="M8 20l-4 4 4 4 4-4" {...d} /></Line>
);
export const StumpsIcon = ({ size }: { size?: number }) => (
  <Line size={size} title="Stumps"><path d="M9 28V8M16 28V8M23 28V8M8 6h5M14 6h4M19 6h5" {...d} /></Line>
);
export const FieldIcon = ({ size }: { size?: number }) => (
  <Line size={size} title="Field"><circle cx="16" cy="16" r="12" {...d} /><circle cx="16" cy="16" r="6" {...d} /><path d="M14 11v10M18 11v10" {...d} /></Line>
);
export const TrophyIcon = ({ size }: { size?: number }) => (
  <Line size={size} title="Winner"><path d="M10 5h12v7a6 6 0 01-12 0zM10 8H5c0 4 2 6 5 6M22 8h5c0 4-2 6-5 6M16 18v5M11 27h10" {...d} /></Line>
);
