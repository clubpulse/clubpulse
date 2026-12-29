'use client';

// Kept so older imports resolve. The product no longer draws a stick figure.
// Callers that need the measured moment use PhaseStill: a real frame, or a clean empty state.

export function PoseFigure(_props: {
  pose: unknown; width: number; height: number; metrics: unknown; mode: unknown; hand: unknown; view?: unknown; shot?: unknown; mirrored?: boolean;
  labels?: 'measured' | 'target';
  bat?: [number, number, number, number] | null;
  size?: number;
  label?: string;
}) {
  return (
    <div className="v8-still-empty" role="status">
      <p>No still is available for this contact. The measurements still stand.</p>
    </div>
  );
}
