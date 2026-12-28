// The broadcast lower-third that sits over the bottom of an analysed clip: an Amber bar, then the numbers that matter in the
// scoreboard face, then small phase stills. A flat dark band with a hairline top rule. No glow, no pills.
// The pace shown is an estimate (see lib/net-lab/pace.ts), not a radar reading. A stat with no reading is left out.

export type LowerThirdStill = { key: string; label: string; src: string };

export function LowerThird({ releaseKph, mark, stills, lift = 0 }: { releaseKph?: number | null; mark?: number | null; stills?: LowerThirdStill[]; lift?: number }) {
  const hasSpeed = typeof releaseKph === 'number' && Number.isFinite(releaseKph);
  const hasMark = typeof mark === 'number' && Number.isFinite(mark);
  const shots = stills ?? [];
  if (!hasSpeed && !hasMark && shots.length === 0) return null;
  return (
    <div className="lower-third" data-lower-third style={lift ? { bottom: lift } : undefined} role="group" aria-label="Scoreboard">
      <div className="lower-third-stats">
        {hasSpeed && (
          <div className="lower-third-stat" data-stat="release-speed">
            <span className="lower-third-label">Estimated pace</span>
            <span><span className="stat-num lower-third-num">{Math.round(releaseKph as number)}</span><span className="lower-third-unit">km/h</span></span>
          </div>
        )}
        {hasMark && (
          <div className="lower-third-stat" data-stat="mark">
            <span className="lower-third-label">Mark</span>
            <span className="stat-num lower-third-num">{Math.round(mark as number)}</span>
          </div>
        )}
      </div>
      {shots.length > 0 && (
        <ul className="lower-third-stills" aria-label="Phases">
          {shots.map((s) => (
            <li key={s.key} data-phase={s.key}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.src} alt={`${s.label} still`} width={56} />
              <span>{s.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
