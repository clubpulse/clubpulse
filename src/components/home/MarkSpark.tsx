// A Technique Mark sparkline. Drawn only when three or more marks are supplied, oldest on the left.
// Presentation only: the caller decides which marks belong together.

export function MarkSpark({ marks, label }: { marks: number[]; label: string }) {
  if (marks.length < 3) return null;
  const w = 960;
  const h = 88;
  const pad = 10;
  const lo = Math.min(...marks);
  const hi = Math.max(...marks);
  const span = Math.max(1, hi - lo);
  const pts = marks.map((m, i) => {
    const x = pad + (i * (w - pad * 2)) / (marks.length - 1);
    const y = h - pad - ((m - lo) / span) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const last = marks[marks.length - 1];
  return (
    <figure className="v8-spark" aria-label={`${label}. ${marks.join(', ')}. Range ${lo} to ${hi}. Latest ${last}.`}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-hidden>
        <polyline fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" points={pts.join(' ')} />
        {marks.map((m, i) => {
          const [x, y] = pts[i].split(',');
          return <circle key={i} cx={x} cy={y} r={i === marks.length - 1 ? 4.5 : 3} fill="currentColor" />;
        })}
      </svg>
      <figcaption>
        <span>
          <span className="v8-eyebrow">{label}</span>
          <small>{lo} to {hi} across {marks.length} clips</small>
        </span>
        <span className="v8-num">{last}</span>
      </figcaption>
    </figure>
  );
}
