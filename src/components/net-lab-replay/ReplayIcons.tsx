// Animated line icons for the replay: each one draws itself in 180 ms (the same .nlc-icon motion as the rest of Net Lab) and holds still for reduced motion.
import type { ReactNode } from 'react';

function Line({ children, size = 24, title }: { children: ReactNode; size?: number; title: string }) {
  return (
    <svg role="img" aria-label={title} width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="nlc-icon">
      {children}
    </svg>
  );
}
const d = { pathLength: 1 } as const;

export const PlayIcon = () => <Line title="Play"><path d="M10 6l15 10-15 10z" {...d} /></Line>;
export const PauseIcon = () => <Line title="Pause"><path d="M11 6v20M21 6v20" {...d} /></Line>;
export const StepBackIcon = () => <Line title="Back one frame"><path d="M22 6l-12 10 12 10zM6 6v20" {...d} /></Line>;
export const StepForwardIcon = () => <Line title="Forward one frame"><path d="M10 6l12 10-12 10zM26 6v20" {...d} /></Line>;
export const ImpactIcon = () => <Line title="Jump to impact"><circle cx="16" cy="16" r="9" {...d} /><path d="M16 3v6M16 23v6M3 16h6M23 16h6" {...d} /></Line>;
export const BallPathIcon = () => <Line title="Ball path"><circle cx="25" cy="22" r="3.5" {...d} /><path d="M4 6c8 0 12 6 16 14" {...d} /></Line>;
export const BatPathIcon = () => <Line title="Bat path"><path d="M24 4l4 4-14 14-4-4z" {...d} /><path d="M10 18l-5 5 4 4 5-5" {...d} /></Line>;
export const BodyIcon = () => <Line title="Body"><circle cx="16" cy="6" r="3" {...d} /><path d="M16 10v10M8 14l8-2 8 2M16 20l-5 8M16 20l5 8" {...d} /></Line>;
